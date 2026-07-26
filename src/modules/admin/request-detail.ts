import { AuditEntityType, DonationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminVerification } from "@/modules/verification-engine";

export async function getAdminRequestDetail(campaignId: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      creator: { select: { id: true, name: true, email: true } },
      beneficiary: true,
      school: { select: { id: true, name: true, status: true } },
      hospital: { select: { id: true, name: true, isActive: true } },
      area: { select: { id: true, name: true, town: true } },
      category: true,
      timeline: { orderBy: { createdAt: "asc" } },
      media: { orderBy: { sortOrder: "asc" } },
      disbursement: true,
      medicalDisbursement: true,
      adminComments: {
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { id: true, name: true, email: true } },
        },
      },
      donations: {
        orderBy: { createdAt: "desc" },
        include: {
          payments: {
            orderBy: { createdAt: "desc" },
            include: {
              receipts: true,
              confirmedBy: { select: { id: true, name: true } },
            },
          },
          receipts: true,
        },
      },
    },
  });

  if (!campaign) return null;

  const verification = await getAdminVerification(campaignId);

  const documents = [
    ...(verification?.documents ?? []).map((d) => ({
      id: d.id,
      kind: String(d.kind),
      label: d.label,
      url: d.url,
      source: "verification" as const,
      createdAt: d.createdAt,
    })),
    ...(verification?.stages ?? []).flatMap((stage) =>
      stage.attachments.map((a) => ({
        id: a.id,
        kind: "STAGE_ATTACHMENT",
        label: a.label || stage.stage,
        url: a.url,
        source: "stage" as const,
        stage: stage.stage,
        createdAt: a.createdAt,
      })),
    ),
  ];

  const payments = campaign.donations.flatMap((d) =>
    d.payments.map((p) => ({
      ...p,
      donation: {
        id: d.id,
        donorName: d.donorName,
        amount: d.amount,
        status: d.status,
        isAnonymous: d.isAnonymous,
      },
    })),
  );

  const donationReceipts = campaign.donations.flatMap((d) =>
    d.receipts.map((r) => ({
      ...r,
      source: "donation" as const,
      donorName: d.isAnonymous ? "Anonymous" : d.donorName,
    })),
  );

  const disbursementReceipts = [
    ...(campaign.disbursement?.receiptUrl
      ? [
          {
            id: `school-${campaign.disbursement.id}`,
            source: "school_disbursement" as const,
            receiptNo: "",
            amount: campaign.disbursement.amount,
            status: campaign.disbursement.status,
            pdfUrl: campaign.disbursement.receiptUrl,
            issuedAt: campaign.disbursement.updatedAt,
            kind: "DISBURSEMENT",
          },
        ]
      : []),
  ];

  const donationIds = campaign.donations.map((d) => d.id);
  const paymentIds = payments.map((p) => p.id);
  const verificationId = verification?.id;
  const disbursementIds = [
    campaign.disbursement?.id,
    campaign.medicalDisbursement?.id,
  ].filter(Boolean) as string[];

  const historyFilters = [
    { entityType: AuditEntityType.CAMPAIGN, entityId: campaignId },
    ...(verificationId
      ? [
          {
            entityType: AuditEntityType.VERIFICATION,
            entityId: verificationId,
          },
        ]
      : []),
    ...(donationIds.length
      ? [
          {
            entityType: AuditEntityType.DONATION,
            entityId: { in: donationIds },
          },
        ]
      : []),
    ...(paymentIds.length
      ? [
          {
            entityType: AuditEntityType.PAYMENT,
            entityId: { in: paymentIds },
          },
        ]
      : []),
    ...(disbursementIds.length
      ? [
          {
            entityType: AuditEntityType.DISBURSEMENT,
            entityId: { in: disbursementIds },
          },
        ]
      : []),
  ];

  const history = await prisma.auditLog.findMany({
    where: { OR: historyFilters },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      actor: { select: { id: true, name: true, email: true } },
    },
  });

  const { donations: _d, adminComments, ...campaignRest } = campaign;

  return {
    campaign: {
      ...campaignRest,
      donorCount: campaign.donations.filter((d) =>
        (
          [
            DonationStatus.CONFIRMED,
            DonationStatus.PARTIAL,
          ] as DonationStatus[]
        ).includes(d.status),
      ).length,
    },
    timeline: campaign.timeline,
    documents,
    verification,
    payments,
    donations: campaign.donations.map((d) => ({
      id: d.id,
      amount: d.amount,
      amountPaid: d.amountPaid,
      donorName: d.isAnonymous ? "Anonymous" : d.donorName,
      status: d.status,
      createdAt: d.createdAt,
      message: d.message,
    })),
    receipts: [...donationReceipts, ...disbursementReceipts],
    comments: adminComments,
    history,
  };
}

export async function addAdminComment(input: {
  campaignId: string;
  authorId: string;
  body: string;
}) {
  const body = input.body.trim();
  if (!body) throw new Error("Comment is required");

  const campaign = await prisma.campaign.findUnique({
    where: { id: input.campaignId },
    select: { id: true },
  });
  if (!campaign) throw new Error("Campaign not found");

  return prisma.adminComment.create({
    data: {
      campaignId: input.campaignId,
      authorId: input.authorId,
      body,
    },
    include: {
      author: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function listAdminComments(campaignId: string) {
  return prisma.adminComment.findMany({
    where: { campaignId },
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { id: true, name: true, email: true } },
    },
  });
}
