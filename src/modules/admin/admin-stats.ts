import { CampaignStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function getAssistAdminStats() {
  const [
    campaignsByStatus,
    pendingVerification,
    pendingPayments,
    publishedCampaigns,
    raisedAgg,
  ] = await Promise.all([
    prisma.campaign.groupBy({
      by: ["status"],
      _count: true,
    }),
    prisma.campaign.count({
      where: {
        status: {
          in: [
            CampaignStatus.PENDING_VERIFICATION,
            CampaignStatus.UNDER_REVIEW,
          ],
        },
      },
    }),
    prisma.payment.count({
      where: { status: PaymentStatus.UNDER_REVIEW },
    }),
    prisma.campaign.count({
      where: {
        status: { in: [CampaignStatus.PUBLISHED, CampaignStatus.FUNDED] },
      },
    }),
    prisma.campaign.aggregate({ _sum: { raisedAmount: true } }),
  ]);

  return {
    campaignsByStatus: Object.fromEntries(
      campaignsByStatus.map((r) => [r.status, r._count]),
    ),
    /** @deprecated alias */
    casesByStatus: Object.fromEntries(
      campaignsByStatus.map((r) => [r.status, r._count]),
    ),
    pendingVerification,
    pendingPayments,
    activeCampaigns: publishedCampaigns,
    publishedCampaigns,
    totalRaised: raisedAgg._sum.raisedAmount ?? 0,
  };
}
