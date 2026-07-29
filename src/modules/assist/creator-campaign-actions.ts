import {
  CampaignStatus,
  TimelineEventType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/modules/shared/application/audit";

/**
 * Creator marks need as fulfilled → COMPLETED (drops from public open listings).
 */
export async function creatorCompleteCampaign(input: {
  campaignId: string;
  creatorId: string;
}) {
  const row = await prisma.campaign.findFirst({
    where: { id: input.campaignId, creatorId: input.creatorId },
  });
  if (!row) throw new Error("Request not found");

  const allowed: CampaignStatus[] = [
    CampaignStatus.PUBLISHED,
    CampaignStatus.FUNDED,
  ];
  if (!allowed.includes(row.status)) {
    throw new Error(`Cannot mark done from status ${row.status}`);
  }

  const updated = await prisma.campaign.update({
    where: { id: input.campaignId },
    data: {
      status: CampaignStatus.COMPLETED,
      timeline: {
        create: {
          eventType: TimelineEventType.STATUS_CHANGED,
          title: "Marked complete by requester",
          body: "Need fulfilled. Campaign closed and removed from open listings.",
        },
      },
    },
  });

  await writeAuditLog({
    entityType: "CAMPAIGN",
    entityId: input.campaignId,
    action: "campaign.completed_by_creator",
    actorId: input.creatorId,
    after: { status: CampaignStatus.COMPLETED },
  });

  return updated;
}

/**
 * Creator withdraws/deletes their assist request.
 */
export async function creatorCancelCampaign(input: {
  campaignId: string;
  creatorId: string;
  reason?: string;
}) {
  const row = await prisma.campaign.findFirst({
    where: { id: input.campaignId, creatorId: input.creatorId },
    include: { creator: true },
  });
  if (!row) throw new Error("Request not found");

  const allowed: CampaignStatus[] = [
    CampaignStatus.DRAFT,
    CampaignStatus.PENDING_VERIFICATION,
    CampaignStatus.UNDER_REVIEW,
    CampaignStatus.APPROVED,
    CampaignStatus.PUBLISHED,
  ];
  if (!allowed.includes(row.status)) {
    throw new Error(`Cannot delete a request in status ${row.status}`);
  }
  if (row.raisedAmount > 0) {
    throw new Error(
      "This request already has donations. Contact support to close it.",
    );
  }

  const reason =
    input.reason?.trim() || "Withdrawn by the person who created this request.";

  const updated = await prisma.campaign.update({
    where: { id: input.campaignId },
    data: {
      status: CampaignStatus.CANCELLED,
      cancelledAt: new Date(),
      timeline: {
        create: {
          eventType: TimelineEventType.STATUS_CHANGED,
          title: "Request deleted by creator",
          body: reason,
        },
      },
    },
  });

  await writeAuditLog({
    entityType: "CAMPAIGN",
    entityId: input.campaignId,
    action: "campaign.cancelled_by_creator",
    actorId: input.creatorId,
    after: { status: CampaignStatus.CANCELLED, reason },
  });

  return updated;
}
