import { CampaignType } from "@prisma/client";
import { z } from "zod";
import type { AssistanceTypeDefinition } from "@/modules/shared/domain/plugin";
import { sharedCampaignFaq } from "@/modules/shared/domain/plugin";

/**
 * Books module adapter — registers BOOK in the CampaignType taxonomy.
 * Create/browse still use legacy Listing routes (/books, /listings).
 * Shared engines are unused until Books migrates onto Campaign.
 */
export const booksCampaignPlugin: AssistanceTypeDefinition = {
  type: CampaignType.BOOK,
  label: "Book Donation & Selling",
  description: "Share or find used textbooks near verified institutions.",
  enabled: true,
  usesCampaignEngine: false,
  href: "/listings",
  newHref: "/books",
  categorySlug: "book",
  verificationChecklist: [],
  createSchema: z.object({}),
  requiredDocKinds: [],
  presentation: {
    storyHeading: "Story",
    neverPaysTo: "beneficiary",
    browseCta: "Post a book listing",
    resolvePayeeName() {
      return "the verified counterparty";
    },
    resolveBeneficiaryName({ beneficiaryName }) {
      return beneficiaryName || "Beneficiary";
    },
    resolveStory({ story, summary }) {
      return story || summary || "";
    },
  },
  toPublicCard(view) {
    return {
      id: view.id,
      type: CampaignType.BOOK,
      title: view.title,
      summary: view.summary,
      slug: view.slug,
      goalAmount: 0,
      raisedAmount: 0,
      status: view.status,
      beneficiaryName: view.beneficiary?.fullName ?? "",
      zakatEligible: view.zakatEligible,
      sadaqahEligible: view.sadaqahEligible,
    };
  },
  buildFaq() {
    return sharedCampaignFaq("the verified counterparty");
  },
};

/** @deprecated use booksCampaignPlugin */
export const booksAssistancePlugin = booksCampaignPlugin;
