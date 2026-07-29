import {
  CampaignStatus,
  TimelineEventType,
  VerificationStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canTransition } from "@/modules/shared/domain/campaign-status";
import { enqueueNotification } from "@/modules/notification/notification-service";
import { writeAuditLog } from "@/modules/shared/application/audit";
import { getPlugin } from "@/modules/shared/registry";
import { decideVerification } from "@/modules/verification/verification-service";

/** Mark every checklist section done so simple admin approve is not blocked. */
function completeChecklistShape(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (value && typeof value === "object" && "done" in value) {
      const row = value as { done?: boolean; notes?: string; flags?: string[] };
      out[key] = {
        ...row,
        done: true,
        notes: row.notes?.trim() || "Confirmed by admin",
        flags: Array.isArray(row.flags) ? row.flags : [],
      };
    } else {
      out[key] = value;
    }
  }
  return out;
}

function defaultCompleteChecklist(type: string): unknown {
  if (type === "MEDICAL") {
    return {
      hospitalVerification: { done: true, notes: "Confirmed by admin" },
      doctorVerification: { done: true, notes: "Confirmed by admin" },
      medicalReportVerification: { done: true, notes: "Confirmed by admin" },
      duplicateDetection: { done: true, notes: "Confirmed by admin", flags: [] },
      fraudDetection: { done: true, notes: "Confirmed by admin", flags: [] },
    };
  }
  return {
    schoolVerification: { done: true, notes: "Confirmed by admin" },
    voucherVerification: { done: true, notes: "Confirmed by admin" },
    guardianVerification: { done: true, notes: "Confirmed by admin" },
    duplicateDetection: { done: true, notes: "Confirmed by admin", flags: [] },
    fraudDetection: { done: true, notes: "Confirmed by admin", flags: [] },
  };
}

/**
 * Admin picks up an incoming request → UNDER_REVIEW.
 * User status becomes "Under review".
 */
export async function claimAssistForReview(input: {
  campaignId: string;
  adminId: string;
}) {
  const row = await prisma.campaign.findUnique({
    where: { id: input.campaignId },
    include: { creator: true, verification: true },
  });
  if (!row) throw new Error("Request not found");

  if (row.status === CampaignStatus.UNDER_REVIEW) {
    return row;
  }
  if (row.status !== CampaignStatus.PENDING_VERIFICATION) {
    throw new Error(`Cannot start review from status ${row.status}`);
  }
  if (!canTransition(row.status, CampaignStatus.UNDER_REVIEW)) {
    throw new Error(`Cannot move to review from ${row.status}`);
  }

  const updated = await prisma.campaign.update({
    where: { id: input.campaignId },
    data: {
      status: CampaignStatus.UNDER_REVIEW,
      timeline: {
        create: {
          eventType: TimelineEventType.STATUS_CHANGED,
          title: "Under admin review",
          body: "An admin picked up this request and is reviewing documents.",
        },
      },
    },
  });

  if (row.verification) {
    await prisma.verification.update({
      where: { id: row.verification.id },
      data: {
        status: VerificationStatus.IN_PROGRESS,
        reviewerId: input.adminId,
      },
    });
  }

  await writeAuditLog({
    entityType: "CAMPAIGN",
    entityId: input.campaignId,
    action: "campaign.claimed_for_review",
    actorId: input.adminId,
    after: { status: CampaignStatus.UNDER_REVIEW },
  });

  await enqueueNotification({
    eventType: "campaign.under_review",
    recipient: row.creator.email,
    subject: "Your assist request is under review",
    body: `“${row.title}” is now under admin review. We will update you after documents are checked.`,
  });

  return updated;
}

/**
 * Approve → publish publicly. Completes checklist automatically for simple admin flow.
 */
export async function approveAssistRequest(input: {
  campaignId: string;
  adminId: string;
  notes?: string;
}) {
  const row = await prisma.campaign.findUnique({
    where: { id: input.campaignId },
    include: { verification: true },
  });
  if (!row) throw new Error("Request not found");

  // Ensure under review first so user status updates if admin skips claim
  if (row.status === CampaignStatus.PENDING_VERIFICATION) {
    await claimAssistForReview(input);
  }

  const plugin = getPlugin(row.type);
  let checklist: unknown =
    row.verification?.checklist ?? defaultCompleteChecklist(row.type);
  if (plugin?.parseChecklist) {
    checklist = completeChecklistShape(
      plugin.parseChecklist(checklist) ?? defaultCompleteChecklist(row.type),
    );
  } else {
    checklist = completeChecklistShape(checklist);
  }

  return decideVerification({
    campaignId: input.campaignId,
    adminId: input.adminId,
    approve: true,
    notes: input.notes?.trim() || "Approved by admin",
    checklist,
  });
}

/**
 * Delete / reject with a required reason. User sees rejected + reason.
 */
export async function deleteAssistRequest(input: {
  campaignId: string;
  adminId: string;
  reason: string;
}) {
  const reason = input.reason.trim();
  if (reason.length < 5) {
    throw new Error("Please provide a clear reason (at least 5 characters)");
  }

  const row = await prisma.campaign.findUnique({
    where: { id: input.campaignId },
  });
  if (!row) throw new Error("Request not found");

  if (
    row.status === CampaignStatus.REJECTED ||
    row.status === CampaignStatus.CANCELLED
  ) {
    throw new Error("Request is already closed");
  }

  if (
    row.status === CampaignStatus.PENDING_VERIFICATION ||
    row.status === CampaignStatus.UNDER_REVIEW
  ) {
    return decideVerification({
      campaignId: input.campaignId,
      adminId: input.adminId,
      approve: false,
      notes: reason,
    });
  }

  if (
    row.status === CampaignStatus.FUNDED ||
    row.status === CampaignStatus.COMPLETED
  ) {
    throw new Error("Cannot delete a funded or completed campaign");
  }

  const updated = await prisma.campaign.update({
    where: { id: input.campaignId },
    data: {
      status: CampaignStatus.CANCELLED,
      cancelledAt: new Date(),
      timeline: {
        create: {
          eventType: TimelineEventType.STATUS_CHANGED,
          title: "Request deleted by admin",
          body: reason,
        },
      },
    },
    include: { creator: true },
  });

  await prisma.verification.updateMany({
    where: { campaignId: input.campaignId },
    data: {
      status: VerificationStatus.REJECTED,
      notes: reason,
      decidedAt: new Date(),
      reviewerId: input.adminId,
    },
  });

  await writeAuditLog({
    entityType: "CAMPAIGN",
    entityId: input.campaignId,
    action: "campaign.deleted_by_admin",
    actorId: input.adminId,
    after: { status: CampaignStatus.CANCELLED, reason },
  });

  await enqueueNotification({
    eventType: "campaign.rejected",
    recipient: updated.creator.email,
    subject: "Assist request closed",
    body: `“${updated.title}” was closed by admin. Reason: ${reason}`,
  });

  return updated;
}
