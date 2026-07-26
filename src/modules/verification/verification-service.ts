import {
  CampaignStatus,
  TimelineEventType,
  VerificationStatus,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canTransition } from "@/modules/shared/domain/campaign-status";
import { normalizeCampaignType } from "@/modules/shared/domain/campaign-type";
import { enqueueNotification } from "@/modules/notification/notification-service";
import { getPlugin, requirePlugin } from "@/modules/shared/registry";
import { missingRequiredDocKinds } from "@/modules/shared/domain/plugin";
import { writeAuditLog } from "@/modules/shared/application/audit";
import {
  finalizeVerification,
  listAdminVerifications,
  startVerificationPipeline,
} from "@/modules/verification-engine";

export async function submitCampaignForReview(
  campaignId: string,
  creatorId: string,
) {
  const row = await prisma.campaign.findFirst({
    where: { id: campaignId, creatorId },
    include: {
      creator: true,
      verification: { include: { documents: true } },
    },
  });
  if (!row) throw new Error("Campaign not found");
  if (!canTransition(row.status, CampaignStatus.PENDING_VERIFICATION)) {
    throw new Error(`Cannot submit from status ${row.status}`);
  }

  const plugin = getPlugin(row.type);
  const docs = row.verification?.documents ?? [];
  if (plugin) {
    const required = plugin.verificationChecklist.filter(
      (c) =>
        c.required &&
        !c.id.includes("VERIFICATION") &&
        !c.id.includes("DETECTION"),
    );
    if (required.length > 0 && docs.length === 0) {
      throw new Error("Upload required verification documents before submitting");
    }
    const missing = missingRequiredDocKinds(
      plugin,
      docs.map((d) => String(d.kind)),
    );
    if (missing.length) {
      throw new Error(`Missing required documents: ${missing.join(", ")}`);
    }
  }

  let checklistJson: Prisma.InputJsonValue | undefined;
  if (plugin?.runRiskChecks && plugin.serializeChecklist) {
    const risk = await plugin.runRiskChecks(campaignId);
    checklistJson = plugin.serializeChecklist(risk.suggestedChecklist);
  }

  const updated = await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: CampaignStatus.PENDING_VERIFICATION,
      timeline: {
        create: {
          eventType: TimelineEventType.SUBMITTED,
          title: "Submitted for verification",
          body: "Universal verification pipeline started.",
        },
      },
    },
  });

  await startVerificationPipeline({
    campaignId,
    actorId: creatorId,
    hasDocuments: docs.length > 0,
    checklist: checklistJson,
  });

  await writeAuditLog({
    entityType: "CAMPAIGN",
    entityId: campaignId,
    action: "campaign.submitted",
    actorId: creatorId,
    after: { status: CampaignStatus.PENDING_VERIFICATION },
  });

  await enqueueNotification({
    eventType: "campaign.submitted",
    recipient: row.creator.email,
    subject: "Campaign submitted for verification",
    body: `Your campaign “${row.title}” is under review. We will email you when verification is complete.`,
  });

  return updated;
}

async function markUnderReview(campaignId: string, fromStatus: CampaignStatus) {
  if (fromStatus !== CampaignStatus.PENDING_VERIFICATION) return;
  await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: CampaignStatus.UNDER_REVIEW,
      timeline: {
        create: {
          eventType: TimelineEventType.STATUS_CHANGED,
          title: "Under admin review",
          body: "Verification checklist in progress.",
        },
      },
    },
  });
}

/** Type-agnostic checklist save - plugin owns schema + serialization. */
export async function saveVerificationChecklist(input: {
  campaignId: string;
  adminId: string;
  checklist: unknown;
  markUnderReview?: boolean;
}) {
  const row = await prisma.campaign.findUnique({
    where: { id: input.campaignId },
  });
  if (!row) throw new Error("Campaign not found");

  const plugin = requirePlugin(row.type);
  if (!plugin.serializeChecklist || !plugin.parseChecklist) {
    throw new Error("This campaign type does not support verification checklists");
  }

  const checklistJson = plugin.serializeChecklist(input.checklist);

  await prisma.verification.upsert({
    where: { campaignId: input.campaignId },
    create: {
      campaignId: input.campaignId,
      status: VerificationStatus.IN_PROGRESS,
      checklist: checklistJson,
      reviewerId: input.adminId,
    },
    update: {
      status: VerificationStatus.IN_PROGRESS,
      checklist: checklistJson,
      reviewerId: input.adminId,
    },
  });

  if (input.markUnderReview) {
    await markUnderReview(input.campaignId, row.status);
  }

  return plugin.parseChecklist(input.checklist);
}

/** @deprecated use saveVerificationChecklist */
export async function saveFeeVerificationChecklist(input: {
  campaignId: string;
  adminId: string;
  checklist: unknown;
  markUnderReview?: boolean;
}) {
  return saveVerificationChecklist(input);
}

/** @deprecated use saveVerificationChecklist */
export async function saveMedicalVerificationChecklist(input: {
  campaignId: string;
  adminId: string;
  checklist: unknown;
  markUnderReview?: boolean;
}) {
  return saveVerificationChecklist(input);
}

export async function decideVerification(input: {
  campaignId: string;
  adminId: string;
  approve: boolean;
  notes?: string;
  checklist?: unknown;
}) {
  const row = await prisma.campaign.findUnique({
    where: { id: input.campaignId },
    include: { creator: true, verification: true },
  });
  if (!row) throw new Error("Campaign not found");
  if (
    row.status !== CampaignStatus.UNDER_REVIEW &&
    row.status !== CampaignStatus.PENDING_VERIFICATION
  ) {
    throw new Error(`Campaign is not awaiting verification (${row.status})`);
  }

  const plugin = getPlugin(row.type);
  if (
    input.approve &&
    plugin?.isChecklistComplete &&
    plugin.parseChecklist &&
    plugin.serializeChecklist
  ) {
    const checklist = plugin.parseChecklist(
      input.checklist ?? row.verification?.checklist,
    );
    if (!plugin.isChecklistComplete(checklist)) {
      throw new Error(
        plugin.approvalIncompleteMessage ||
          "Complete all required verification checks before approval",
      );
    }
    await prisma.verification.update({
      where: { campaignId: input.campaignId },
      data: { checklist: plugin.serializeChecklist(checklist) },
    });
  }

  await finalizeVerification({
    campaignId: input.campaignId,
    adminId: input.adminId,
    approve: input.approve,
    comment: input.notes,
  });

  return prisma.campaign.findUniqueOrThrow({
    where: { id: input.campaignId },
  });
}

export async function listPendingVerifications(typeRaw?: string) {
  const type = typeRaw ? normalizeCampaignType(typeRaw) : null;
  return listAdminVerifications(type || undefined);
}
