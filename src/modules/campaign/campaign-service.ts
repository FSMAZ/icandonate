import {
  CampaignStatus,
  CampaignType,
  DonationStatus,
  TimelineEventType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isOpenForDonations } from "@/modules/shared/domain/campaign-status";
import { normalizeCampaignType } from "@/modules/shared/domain/campaign-type";
import { writeAuditLog } from "@/modules/shared/application/audit";

/** Move APPROVED → PUBLISHED and mark fundraising open. */
export async function publishCampaign(campaignId: string, actorId?: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
  });
  if (!campaign) throw new Error("Campaign not found");
  if (
    campaign.status !== CampaignStatus.APPROVED &&
    campaign.status !== CampaignStatus.PUBLISHED
  ) {
    throw new Error(`Cannot publish from status ${campaign.status}`);
  }
  if (campaign.status === CampaignStatus.PUBLISHED) return campaign;

  const updated = await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: CampaignStatus.PUBLISHED,
      publishedAt: new Date(),
      timeline: {
        create: {
          eventType: TimelineEventType.PUBLISHED,
          title: "Campaign published",
          body: "Open for donations.",
        },
      },
    },
  });

  await writeAuditLog({
    entityType: "CAMPAIGN",
    entityId: campaignId,
    action: "campaign.published",
    actorId,
    after: { status: CampaignStatus.PUBLISHED },
  });

  return updated;
}

export async function getCampaignBySlug(slug: string) {
  const campaign = await prisma.campaign.findFirst({
    where: {
      slug,
      status: {
        in: [
          CampaignStatus.PUBLISHED,
          CampaignStatus.FUNDED,
          CampaignStatus.COMPLETED,
        ],
      },
    },
    include: {
      beneficiary: true,
      hospital: true,
      school: { select: { id: true, name: true, type: true, board: true } },
      area: { select: { id: true, name: true, town: true } },
      category: true,
      creator: { select: { id: true, name: true } },
      media: { orderBy: { sortOrder: "asc" } },
      timeline: { orderBy: { createdAt: "asc" } },
      disbursement: true,
      medicalDisbursement: true,
      updates: {
        where: { isPublic: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
      donations: {
        where: { status: { in: [DonationStatus.CONFIRMED, DonationStatus.PARTIAL] } },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          amount: true,
          amountPaid: true,
          donorName: true,
          isAnonymous: true,
          message: true,
          createdAt: true,
        },
      },
      _count: {
        select: {
          donations: {
            where: {
              status: {
                in: [DonationStatus.CONFIRMED, DonationStatus.PARTIAL],
              },
            },
          },
        },
      },
    },
  });

  if (!campaign) return null;

  const { getPublicVerificationTimeline } = await import(
    "@/modules/verification-engine"
  );
  const { getCampaignFaq } = await import("@/modules/campaign/campaign-faq");

  const [verificationTimeline, related] = await Promise.all([
    getPublicVerificationTimeline(campaign.id),
    listRelatedCampaigns(campaign.id, campaign.type),
  ]);

  const details =
    campaign.details && typeof campaign.details === "object"
      ? (campaign.details as Record<string, unknown>)
      : {};

  const { getPlugin } = await import("@/modules/shared/registry");
  const plugin = getPlugin(campaign.type);
  const institutionName =
    plugin?.presentation.resolveInstitutionName?.({
      details,
      schoolName: campaign.school?.name,
      hospitalName: campaign.hospital?.name,
    }) ||
    campaign.school?.name ||
    campaign.hospital?.name ||
    undefined;

  const payeeLabel =
    plugin?.presentation.resolvePayeeLabel?.({
      details,
      institutionName: institutionName || undefined,
    }) || institutionName;

  const gallery = campaign.media.filter(
    (m) => m.kind === "IMAGE" || m.kind === "VIDEO",
  );
  const documents = campaign.media.filter((m) => m.kind === "DOCUMENT");

  return {
    ...campaign,
    // Public: approved verification timeline only (no internal docs/comments)
    verificationTimeline,
    gallery,
    documents,
    related,
    faq: getCampaignFaq(campaign.type, {
      institutionName: institutionName || undefined,
      payeeLabel: payeeLabel || undefined,
    }),
    verified: verificationTimeline.length > 0,
    donorCount: campaign._count.donations,
    remainingAmount: Math.max(0, campaign.goalAmount - campaign.raisedAmount),
    progressPct: Math.min(
      100,
      Math.round(
        (campaign.raisedAmount / Math.max(campaign.goalAmount, 1)) * 100,
      ),
    ),
    donations: campaign.donations.map((d) => ({
      ...d,
      donorName: d.isAnonymous ? "Anonymous" : d.donorName,
    })),
  };
}

export async function listRelatedCampaigns(
  campaignId: string,
  type: CampaignType,
  take = 3,
) {
  return prisma.campaign.findMany({
    where: {
      id: { not: campaignId },
      type,
      status: {
        in: [CampaignStatus.PUBLISHED, CampaignStatus.FUNDED],
      },
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    orderBy: { publishedAt: "desc" },
    take,
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      type: true,
      status: true,
      goalAmount: true,
      raisedAmount: true,
      beneficiary: { select: { fullName: true } },
      media: {
        where: { kind: "IMAGE" },
        orderBy: { sortOrder: "asc" },
        take: 1,
        select: { url: true, caption: true },
      },
    },
  });
}

export async function listPublishedCampaigns(typeRaw?: string) {
  const type = typeRaw ? normalizeCampaignType(typeRaw) : null;
  if (typeRaw && !type) return [];

  return prisma.campaign.findMany({
    where: {
      status: {
        in: [CampaignStatus.PUBLISHED, CampaignStatus.FUNDED],
      },
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      ...(type ? { type } : {}),
    },
    orderBy: { publishedAt: "desc" },
    include: {
      beneficiary: { select: { fullName: true } },
      category: true,
    },
  });
}

export async function expireDueCampaigns() {
  const due = await prisma.campaign.findMany({
    where: {
      status: CampaignStatus.PUBLISHED,
      expiresAt: { lte: new Date() },
    },
    select: { id: true },
  });

  for (const row of due) {
    await prisma.campaign.update({
      where: { id: row.id },
      data: {
        status: CampaignStatus.EXPIRED,
        timeline: {
          create: {
            eventType: TimelineEventType.EXPIRED,
            title: "Campaign expired",
            body: "Fundraising window closed.",
          },
        },
      },
    });
  }

  return due.length;
}

export function assertDonatable(campaign: {
  status: CampaignStatus;
  expiresAt: Date | null;
  allowPartialDonations: boolean;
  goalAmount: number;
  raisedAmount: number;
}) {
  if (!isOpenForDonations(campaign.status)) {
    throw new Error("Campaign is not open for donations");
  }
  if (campaign.expiresAt && campaign.expiresAt <= new Date()) {
    throw new Error("Campaign has expired");
  }
}
