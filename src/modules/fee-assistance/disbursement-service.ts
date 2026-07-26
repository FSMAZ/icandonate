import {
  CampaignStatus,
  CampaignType,
  DisbursementStatus,
  TimelineEventType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/modules/shared/application/audit";
import { enqueueNotification } from "@/modules/notification/notification-service";

/**
 * Disburse raised funds to the school (never to the student).
 * Uploading a verified school receipt auto-completes the campaign.
 */
export async function markSentToSchool(input: {
  campaignId: string;
  adminId: string;
  amount?: number;
  schoolAccount?: string;
  transferRef?: string;
}) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: input.campaignId },
    include: { creator: true, school: true, disbursement: true },
  });
  if (!campaign) throw new Error("Campaign not found");
  if (campaign.type !== CampaignType.EDUCATION_FEES) {
    throw new Error("Disbursement is only for education fee campaigns");
  }
  if (
    campaign.status !== CampaignStatus.FUNDED &&
    !(
      campaign.status === CampaignStatus.PUBLISHED &&
      campaign.raisedAmount >= campaign.goalAmount
    )
  ) {
    throw new Error(
      `Campaign must reach its goal before school payout (status: ${campaign.status})`,
    );
  }
  if (campaign.raisedAmount <= 0) {
    throw new Error("No funds raised to disburse");
  }

  const amount = input.amount ?? campaign.raisedAmount;
  const row = await prisma.schoolDisbursement.upsert({
    where: { campaignId: input.campaignId },
    create: {
      campaignId: input.campaignId,
      schoolId: campaign.schoolId,
      amount,
      status: DisbursementStatus.SENT_TO_SCHOOL,
      schoolAccount: input.schoolAccount?.trim() || "",
      transferRef: input.transferRef?.trim() || "",
      paidAt: new Date(),
      actorId: input.adminId,
    },
    update: {
      amount,
      status: DisbursementStatus.SENT_TO_SCHOOL,
      schoolAccount: input.schoolAccount?.trim() || "",
      transferRef: input.transferRef?.trim() || "",
      paidAt: new Date(),
      actorId: input.adminId,
    },
  });

  await prisma.campaign.update({
    where: { id: input.campaignId },
    data: {
      timeline: {
        create: {
          eventType: TimelineEventType.DISBURSED,
          title: "Funds sent to school",
          body: `Rs ${amount.toLocaleString()} transferred to school. Money never goes to the student.`,
        },
      },
    },
  });

  await writeAuditLog({
    entityType: "DISBURSEMENT",
    entityId: row.id,
    action: "disbursement.sent_to_school",
    actorId: input.adminId,
    after: { amount, status: DisbursementStatus.SENT_TO_SCHOOL },
  });

  await enqueueNotification({
    eventType: "disbursement.sent",
    recipient: campaign.creator.email,
    subject: "Fee assistance paid to school",
    body: `Funds for “${campaign.title}” were sent to the school. A school receipt will close the campaign.`,
  });

  return row;
}

/** Upload school fee receipt → verify → auto-complete campaign. */
export async function uploadSchoolReceipt(input: {
  campaignId: string;
  adminId: string;
  receiptUrl: string;
  receiptNote?: string;
}) {
  if (!input.receiptUrl?.trim()) throw new Error("Receipt URL required");

  const campaign = await prisma.campaign.findUnique({
    where: { id: input.campaignId },
    include: { creator: true, disbursement: true },
  });
  if (!campaign) throw new Error("Campaign not found");
  if (!campaign.disbursement) {
    throw new Error("Mark funds sent to school before uploading receipt");
  }

  const completed = await prisma.$transaction(async (tx) => {
    const disbursement = await tx.schoolDisbursement.update({
      where: { campaignId: input.campaignId },
      data: {
        receiptUrl: input.receiptUrl.trim(),
        receiptNote: input.receiptNote?.trim() || "",
        receiptAt: new Date(),
        verifiedAt: new Date(),
        completedAt: new Date(),
        status: DisbursementStatus.COMPLETED,
        actorId: input.adminId,
      },
    });

    await tx.campaign.update({
      where: { id: input.campaignId },
      data: {
        status: CampaignStatus.COMPLETED,
        completedAt: new Date(),
        timeline: {
          createMany: {
            data: [
              {
                eventType: TimelineEventType.RECEIPT_UPLOADED,
                title: "School receipt uploaded",
                body: "Official school receipt verified.",
              },
              {
                eventType: TimelineEventType.STATUS_CHANGED,
                title: "Campaign completed",
                body: "Fee paid to school. Campaign closed automatically.",
              },
            ],
          },
        },
      },
    });

    return disbursement;
  });

  await writeAuditLog({
    entityType: "DISBURSEMENT",
    entityId: completed.id,
    action: "disbursement.completed",
    actorId: input.adminId,
    after: { status: DisbursementStatus.COMPLETED },
  });

  await enqueueNotification({
    eventType: "campaign.completed",
    recipient: campaign.creator.email,
    subject: "Fee campaign completed",
    body: `“${campaign.title}” is complete. School receipt is on file and the campaign is closed.`,
  });

  return completed;
}

export async function listFundedForDisbursement() {
  return prisma.campaign.findMany({
    where: {
      type: CampaignType.EDUCATION_FEES,
      status: { in: [CampaignStatus.FUNDED, CampaignStatus.PUBLISHED] },
      raisedAmount: { gt: 0 },
      OR: [
        { disbursement: null },
        {
          disbursement: {
            status: {
              in: [
                DisbursementStatus.PENDING,
                DisbursementStatus.SENT_TO_SCHOOL,
                DisbursementStatus.RECEIPT_UPLOADED,
              ],
            },
          },
        },
      ],
    },
    orderBy: { fundedAt: "desc" },
    include: {
      school: { select: { id: true, name: true } },
      beneficiary: { select: { fullName: true } },
      disbursement: true,
    },
  });
}
