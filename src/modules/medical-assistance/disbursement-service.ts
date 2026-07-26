import {
  CampaignStatus,
  CampaignType,
  DisbursementStatus,
  MedicalPayee,
  TimelineEventType,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/modules/shared/application/audit";
import { enqueueNotification } from "@/modules/notification/notification-service";
import { parseMedicalDetails, type CompletionDoc } from "./types";

/**
 * Disburse raised funds to hospital or pharmacy (never to the patient).
 * Uploading completion medical docs auto-completes the campaign.
 */
export async function markSentToMedicalPayee(input: {
  campaignId: string;
  adminId: string;
  amount?: number;
  payeeType?: MedicalPayee | "HOSPITAL" | "PHARMACY";
  payeeName?: string;
  payeeAccount?: string;
  transferRef?: string;
}) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: input.campaignId },
    include: { creator: true, hospital: true, medicalDisbursement: true },
  });
  if (!campaign) throw new Error("Campaign not found");
  if (campaign.type !== CampaignType.MEDICAL) {
    throw new Error("Disbursement is only for medical campaigns");
  }
  if (
    campaign.status !== CampaignStatus.FUNDED &&
    !(
      campaign.status === CampaignStatus.PUBLISHED &&
      campaign.raisedAmount >= campaign.goalAmount
    )
  ) {
    throw new Error(
      `Campaign must reach its goal before hospital/pharmacy payout (status: ${campaign.status})`,
    );
  }
  if (campaign.raisedAmount <= 0) {
    throw new Error("No funds raised to disburse");
  }

  const details = parseMedicalDetails(campaign.details);
  const payeeType =
    (input.payeeType as MedicalPayee) ||
    (details?.payeePreference === "PHARMACY"
      ? MedicalPayee.PHARMACY
      : MedicalPayee.HOSPITAL);
  const payeeName =
    input.payeeName?.trim() ||
    details?.hospitalName ||
    campaign.hospital?.name ||
    (payeeType === MedicalPayee.PHARMACY ? "Pharmacy" : "Hospital");
  const amount = input.amount ?? campaign.raisedAmount;
  const status =
    payeeType === MedicalPayee.PHARMACY
      ? DisbursementStatus.SENT_TO_PHARMACY
      : DisbursementStatus.SENT_TO_HOSPITAL;

  const row = await prisma.medicalDisbursement.upsert({
    where: { campaignId: input.campaignId },
    create: {
      campaignId: input.campaignId,
      hospitalId: campaign.hospitalId,
      payeeType,
      payeeName,
      amount,
      status,
      payeeAccount: input.payeeAccount?.trim() || "",
      transferRef: input.transferRef?.trim() || "",
      paidAt: new Date(),
      actorId: input.adminId,
    },
    update: {
      payeeType,
      payeeName,
      amount,
      status,
      payeeAccount: input.payeeAccount?.trim() || "",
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
          title: `Funds sent to ${payeeType === MedicalPayee.PHARMACY ? "pharmacy" : "hospital"}`,
          body: `Rs ${amount.toLocaleString()} transferred to ${payeeName}. Money never goes to the patient.`,
        },
      },
    },
  });

  await writeAuditLog({
    entityType: "DISBURSEMENT",
    entityId: row.id,
    action: "medical_disbursement.sent",
    actorId: input.adminId,
    after: { amount, status, payeeType },
  });

  await enqueueNotification({
    eventType: "disbursement.sent",
    recipient: campaign.creator.email,
    subject: "Medical assistance paid to care provider",
    body: `Funds for “${campaign.title}” were sent to ${payeeName}. Treatment docs will close the campaign.`,
  });

  return row;
}

/** Upload invoices / bills / discharge / treatment report → auto-complete. */
export async function uploadMedicalCompletionDocs(input: {
  campaignId: string;
  adminId: string;
  documents: CompletionDoc[];
  receiptNote?: string;
}) {
  if (!input.documents?.length) {
    throw new Error("Upload at least one completion document");
  }

  const kinds = new Set(input.documents.map((d) => d.kind.toUpperCase()));
  const hasBill =
    kinds.has("INVOICE") ||
    kinds.has("MEDICINE_BILL") ||
    kinds.has("HOSPITAL_BILL");
  const hasOutcome =
    kinds.has("DISCHARGE_SUMMARY") || kinds.has("TREATMENT_REPORT");
  if (!hasBill || !hasOutcome) {
    throw new Error(
      "Need a bill/invoice and a discharge summary or treatment report",
    );
  }

  const campaign = await prisma.campaign.findUnique({
    where: { id: input.campaignId },
    include: { creator: true, medicalDisbursement: true },
  });
  if (!campaign) throw new Error("Campaign not found");
  if (!campaign.medicalDisbursement) {
    throw new Error("Mark funds sent to hospital/pharmacy before uploading docs");
  }

  const docsJson = input.documents.map((d) => ({
    kind: d.kind.toUpperCase(),
    label: d.label || d.kind,
    url: d.url.trim(),
  })) as unknown as Prisma.InputJsonValue;

  const completed = await prisma.$transaction(async (tx) => {
    const disbursement = await tx.medicalDisbursement.update({
      where: { campaignId: input.campaignId },
      data: {
        completionDocs: docsJson,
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
                title: "Medical completion documents uploaded",
                body: "Invoices / bills and treatment outcome verified.",
              },
              {
                eventType: TimelineEventType.TREATMENT_UPDATE,
                title: "Treatment documented",
                body: "Hospital/pharmacy documentation on file.",
              },
              {
                eventType: TimelineEventType.STATUS_CHANGED,
                title: "Campaign completed",
                body: "Paid to care provider. Campaign closed automatically.",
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
    action: "medical_disbursement.completed",
    actorId: input.adminId,
    after: { status: DisbursementStatus.COMPLETED },
  });

  await enqueueNotification({
    eventType: "campaign.completed",
    recipient: campaign.creator.email,
    subject: "Medical campaign completed",
    body: `“${campaign.title}” is complete. Treatment documentation is on file and the campaign is closed.`,
  });

  return completed;
}

export async function listFundedMedicalForDisbursement() {
  return prisma.campaign.findMany({
    where: {
      type: CampaignType.MEDICAL,
      status: { in: [CampaignStatus.FUNDED, CampaignStatus.PUBLISHED] },
      raisedAmount: { gt: 0 },
      OR: [
        { medicalDisbursement: null },
        {
          medicalDisbursement: {
            status: {
              in: [
                DisbursementStatus.PENDING,
                DisbursementStatus.SENT_TO_HOSPITAL,
                DisbursementStatus.SENT_TO_PHARMACY,
                DisbursementStatus.RECEIPT_UPLOADED,
              ],
            },
          },
        },
      ],
    },
    orderBy: { fundedAt: "desc" },
    include: {
      hospital: { select: { id: true, name: true } },
      beneficiary: { select: { fullName: true } },
      medicalDisbursement: true,
    },
  });
}
