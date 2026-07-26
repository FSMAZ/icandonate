import { CampaignStatus } from "@prisma/client";

export const CAMPAIGN_STATUSES = Object.values(
  CampaignStatus,
) as CampaignStatus[];

export type { CampaignStatus };

/** Allowed transitions for the campaign lifecycle. */
export const CAMPAIGN_TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  DRAFT: ["PENDING_VERIFICATION", "CANCELLED"],
  PENDING_VERIFICATION: ["UNDER_REVIEW", "APPROVED", "REJECTED", "CANCELLED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED", "PENDING_VERIFICATION"],
  APPROVED: ["PUBLISHED", "CANCELLED"],
  REJECTED: [],
  PUBLISHED: ["FUNDED", "COMPLETED", "CANCELLED", "EXPIRED"],
  FUNDED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
  EXPIRED: [],
};

export function canTransition(from: CampaignStatus, to: CampaignStatus) {
  return CAMPAIGN_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isOpenForDonations(status: CampaignStatus) {
  return status === CampaignStatus.PUBLISHED || status === CampaignStatus.FUNDED;
}
