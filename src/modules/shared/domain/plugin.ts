import type { z } from "zod";
import type { Prisma } from "@prisma/client";
import type { CampaignType } from "./campaign-type";
import type { CampaignStatus } from "./campaign-status";
import type { CreateCampaignInput } from "@/modules/shared/application/campaign-create-service";

export type ChecklistItem = {
  id: string;
  label: string;
  required: boolean;
};

export type PublicCard = {
  id: string;
  type: CampaignType;
  title: string;
  summary: string;
  slug: string;
  goalAmount: number;
  raisedAmount: number;
  status: CampaignStatus | string;
  beneficiaryName: string;
  zakatEligible: boolean;
  sadaqahEligible: boolean;
};

export type CampaignView = {
  id: string;
  type: CampaignType | string;
  status: CampaignStatus | string;
  title: string;
  summary: string;
  slug: string;
  goalAmount: number;
  raisedAmount: number;
  zakatEligible: boolean;
  sadaqahEligible: boolean;
  beneficiary?: { fullName: string } | null;
  details?: Record<string, unknown> | null;
};

export type CampaignFaqItem = { question: string; answer: string };

export type RiskCheckResult = {
  duplicateFlags: string[];
  fraudFlags: string[];
  suggestedChecklist: Record<string, unknown>;
};

export type AssistancePresentation = {
  /** Section heading for the public story block */
  storyHeading: string;
  /** Who never receives cash (student / patient / beneficiary) */
  neverPaysTo: string;
  /** CTA on empty browse lists */
  browseCta: string;
  resolvePayeeName(ctx: {
    details: Record<string, unknown>;
    schoolName?: string | null;
    hospitalName?: string | null;
  }): string;
  resolveBeneficiaryName(ctx: {
    details: Record<string, unknown>;
    beneficiaryName?: string | null;
  }): string;
  resolveStory(ctx: {
    details: Record<string, unknown>;
    story?: string | null;
    summary?: string | null;
  }): string;
  /** Optional institution name used for FAQ / SEO context */
  resolveInstitutionName?(ctx: {
    details: Record<string, unknown>;
    schoolName?: string | null;
    hospitalName?: string | null;
  }): string | undefined;
  resolvePayeeLabel?(ctx: {
    details: Record<string, unknown>;
    institutionName?: string;
  }): string | undefined;
};

export type DisbursementSendInput = {
  campaignId: string;
  adminId: string;
  amount?: number;
  transferRef?: string;
  schoolAccount?: string;
  payeeType?: "HOSPITAL" | "PHARMACY";
  payeeName?: string;
  payeeAccount?: string;
};

export type DisbursementReceiptInput = {
  campaignId: string;
  adminId: string;
  /** School receipt URL (education) or convenience single URL (medical) */
  receiptUrl?: string;
  notes?: string;
  documents?: { kind: string; label?: string; url: string }[];
};

/**
 * Configuration contract for every assistance module.
 * Engines (auth, verification, campaign, donation, payment, notifications,
 * messaging, admin) must call these hooks - never `if (type === …)`.
 */
export interface AssistanceTypeDefinition {
  type: CampaignType;
  label: string;
  description: string;
  enabled: boolean;
  /** When false, create/browse stay on legacy module routes (e.g. Books listings). */
  usesCampaignEngine: boolean;
  href: string;
  newHref: string;
  categorySlug: string;
  verificationChecklist: ChecklistItem[];
  createSchema: z.ZodTypeAny;
  toPublicCard(view: CampaignView): PublicCard;

  presentation: AssistancePresentation;
  /** Document kinds that must exist before submit */
  requiredDocKinds: readonly string[];
  /** Accept alternate kinds for a required kind (e.g. CNIC ↔ GUARDIAN_CNIC) */
  docKindAliases?: Record<string, readonly string[]>;

  /** Map validated create body → shared CreateCampaignInput */
  toCreateInput?(parsed: unknown, creatorId: string): CreateCampaignInput;

  runRiskChecks?(campaignId: string): Promise<RiskCheckResult>;
  /** Body schema for PATCH admin checklist (includes `checklist` + optional flags) */
  checklistBodySchema?: z.ZodTypeAny;
  serializeChecklist?(checklist: unknown): Prisma.InputJsonValue;
  parseChecklist?(raw: unknown): unknown;
  isChecklistComplete?(checklist: unknown): boolean;
  approvalIncompleteMessage?: string;

  buildFaq?(ctx: {
    institutionName?: string;
    payeeLabel?: string;
  }): CampaignFaqItem[];

  markDisbursementSent?(input: DisbursementSendInput): Promise<unknown>;
  attachDisbursementReceipt?(input: DisbursementReceiptInput): Promise<unknown>;
  /** Admin UI: which disbursement shape to render */
  disbursementUi?: "school" | "medical_payee";
}

/** @deprecated Prefer AssistanceTypeDefinition - alias kept for gradual migration */
export type CampaignTypePlugin = AssistanceTypeDefinition;

/** Shared FAQ answers every campaign type can append. */
export function sharedCampaignFaq(payee: string): CampaignFaqItem[] {
  return [
    {
      question: "Is this campaign verified?",
      answer:
        "Yes. Published campaigns pass identity, institution, fraud, and manual review stages. Only approved verification steps appear on this page.",
    },
    {
      question: "Where does my donation go?",
      answer: `Funds are paid to ${payee} - never directly to the beneficiary. Disbursement receipts close the campaign.`,
    },
    {
      question: "Can I donate anonymously?",
      answer:
        "Yes, when the campaign allows anonymous gifts. Your name will appear as Anonymous on the public donor list.",
    },
    {
      question: "How do bank transfers work?",
      answer:
        "Choose bank transfer, follow the payment instructions, then upload proof. Our team confirms the payment before it counts toward the goal.",
    },
  ];
}

export function missingRequiredDocKinds(
  plugin: Pick<AssistanceTypeDefinition, "requiredDocKinds" | "docKindAliases">,
  presentKinds: readonly string[],
): string[] {
  const kinds = new Set(
    presentKinds.map((k) => String(k).trim().toUpperCase()),
  );
  return plugin.requiredDocKinds.filter((required) => {
    const key = required.toUpperCase();
    if (kinds.has(key)) return false;
    const aliases = plugin.docKindAliases?.[required] ?? plugin.docKindAliases?.[key] ?? [];
    return !aliases.some((a) => kinds.has(String(a).toUpperCase()));
  });
}
