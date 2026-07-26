import { CampaignType } from "@prisma/client";

/** All campaign types - sourced from Prisma enum, never hardcoded elsewhere. */
export const CAMPAIGN_TYPES = Object.values(CampaignType) as CampaignType[];

export type { CampaignType };

export function isCampaignType(value: string): value is CampaignType {
  return (CAMPAIGN_TYPES as string[]).includes(value);
}

/** Normalize API aliases (FEE → EDUCATION_FEES, BOOKS → BOOK). */
export function normalizeCampaignType(raw: string): CampaignType | null {
  const upper = raw.trim().toUpperCase();
  if (isCampaignType(upper)) return upper;
  if (upper === "FEE" || upper === "FEES" || upper === "EDUCATION") {
    return CampaignType.EDUCATION_FEES;
  }
  if (upper === "BOOKS") return CampaignType.BOOK;
  return null;
}
