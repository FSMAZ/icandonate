import { CampaignType } from "@prisma/client";
import { z } from "zod";
import type {
  AssistanceTypeDefinition,
  CampaignFaqItem,
} from "@/modules/shared/domain/plugin";
import { sharedCampaignFaq } from "@/modules/shared/domain/plugin";
import type { CreateCampaignInput } from "@/modules/shared/application/campaign-create-service";
import {
  FEE_OPTIONAL_DOC_KINDS,
  FEE_REQUIRED_DOC_KINDS,
  feeGoalAmount,
  type FeeVerificationChecklist,
} from "./types";
import {
  checklistToJson,
  feeChecklistComplete,
  parseFeeChecklist,
  runFeeRiskChecks,
} from "./verification-checks";
import {
  markSentToSchool,
  uploadSchoolReceipt,
} from "./disbursement-service";

function isValidDocUrl(v: string) {
  const url = v.trim();
  if (url.startsWith("/api/uploads/")) return url.length > 14;
  if (url.startsWith("data:image/")) return url.length > 32;
  try {
    // eslint-disable-next-line no-new
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

const docSchema = z.object({
  kind: z.string().min(2),
  label: z.string().optional(),
  url: z
    .string()
    .min(8)
    .refine(isValidDocUrl, { message: "Invalid document URL" }),
});

const checkSchema = z.object({
  done: z.boolean(),
  notes: z.string().max(800).optional().default(""),
});

const flagsSchema = checkSchema.extend({
  flags: z.array(z.string()).optional().default([]),
});

export const educationFeesCreateSchema = z
  .object({
    studentName: z.string().trim().min(2).max(120),
    fatherName: z.string().trim().min(2).max(120),
    guardianName: z.string().trim().min(2).max(120),
    guardianPhone: z.string().trim().min(10).max(20),
    guardianCnic: z
      .string()
      .trim()
      .regex(/^\d{5}-\d{7}-\d$/, "CNIC format: 12345-1234567-1"),
    studentBForm: z.string().trim().max(40).optional().default("N/A"),
    institutionName: z.string().trim().min(2).max(160),
    classGrade: z.string().trim().max(40).optional().default(""),
    board: z.string().trim().max(80).optional().default(""),
    monthlyFee: z.number().int().min(0).default(0),
    outstandingFee: z.number().int().min(0).default(0),
    admissionFee: z.number().int().min(0).default(0),
    examFee: z.number().int().min(0).default(0),
    reason: z.string().trim().min(10).max(4000),
    familyIncome: z.number().int().min(0).optional().default(0),
    schoolContact: z.string().trim().min(7).max(40),
    principalContact: z.string().trim().max(40).optional().default(""),
    locationNote: z.string().trim().max(200).optional().default(""),
    schoolId: z.string().optional().nullable(),
    areaId: z.string().optional().nullable(),
    zakatEligible: z.boolean().optional(),
    sadaqahEligible: z.boolean().optional(),
    expiresAt: z.string().datetime().optional().nullable(),
    documents: z.array(docSchema).min(2, "Upload fee voucher and result card"),
  })
  .superRefine((data, ctx) => {
    const goal = feeGoalAmount(data);
    if (goal < 500) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Selected fee amounts must total at least Rs 500",
        path: ["outstandingFee"],
      });
    }
    const kinds = new Set(data.documents.map((d) => d.kind.toUpperCase()));
    for (const kind of FEE_REQUIRED_DOC_KINDS) {
      if (!kinds.has(kind)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Missing required document: ${kind}`,
          path: ["documents"],
        });
      }
    }
    void FEE_OPTIONAL_DOC_KINDS;
  });

type FeeCreate = z.infer<typeof educationFeesCreateSchema>;

function toFeeCreateInput(parsed: unknown, creatorId: string): CreateCampaignInput {
  const d = parsed as FeeCreate;
  const goal = feeGoalAmount(d);
  const placeBits = [d.classGrade, d.institutionName, d.board]
    .map((s) => s?.trim())
    .filter(Boolean);
  const placeLine = placeBits.length
    ? `${d.studentName} studies at ${placeBits.join(" · ")}.`
    : `${d.studentName} needs verified fee support.`;
  const story = [
    placeLine,
    d.reason,
    "Donations are paid directly to the school - never to the student.",
  ].join("\n\n");

  return {
    type: CampaignType.EDUCATION_FEES,
    creatorId,
    title: d.classGrade?.trim()
      ? `Fee assistance for ${d.studentName} - ${d.classGrade}`
      : `Fee assistance for ${d.studentName}`,
    summary: `Help cover verified school fees for ${d.studentName} at ${d.institutionName}.`,
    story,
    beneficiaryName: d.studentName,
    beneficiaryPhone: d.guardianPhone,
    goalAmount: goal,
    schoolId: d.schoolId,
    areaId: d.areaId,
    // One-shot cover: donor pays the full remaining amount (not a ranged campaign).
    allowPartialDonations: false,
    allowRecurringDonations: false,
    zakatEligible: d.zakatEligible ?? true,
    sadaqahEligible: d.sadaqahEligible ?? true,
    expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
    details: {
      studentName: d.studentName,
      fatherName: d.fatherName,
      guardianName: d.guardianName,
      guardianPhone: d.guardianPhone,
      guardianCnic: d.guardianCnic,
      studentBForm: d.studentBForm,
      institutionName: d.institutionName,
      classGrade: d.classGrade || "",
      board: d.board || "",
      monthlyFee: d.monthlyFee,
      outstandingFee: d.outstandingFee,
      admissionFee: d.admissionFee,
      examFee: d.examFee,
      reason: d.reason,
      familyIncome: d.familyIncome ?? 0,
      schoolContact: d.schoolContact,
      principalContact: d.principalContact || "",
      locationNote: d.locationNote || "",
    },
    documents: d.documents,
  };
}

function buildFeeFaq(ctx: {
  institutionName?: string;
  payeeLabel?: string;
}): CampaignFaqItem[] {
  const institution = ctx.institutionName || ctx.payeeLabel || "the school";
  return [
    {
      question: "Who receives education fee assistance?",
      answer: `Verified fee assistance is paid to ${institution}. Students and guardians never receive cash transfers.`,
    },
    ...sharedCampaignFaq(institution),
    {
      question: "What closes an education fee request?",
      answer:
        "A school receipt after disbursement. Once uploaded and verified, the request is marked complete.",
    },
  ];
}

export const educationFeesPlugin: AssistanceTypeDefinition = {
  type: CampaignType.EDUCATION_FEES,
  label: "Education Fee Assistance",
  description:
    "Verified fee support - donations go directly to the school, never to the student.",
  enabled: true,
  usesCampaignEngine: true,
  href: "/assist/fee",
  newHref: "/assist/fee/new",
  categorySlug: "education-fees",
  verificationChecklist: [
    { id: "FEE_VOUCHER", label: "Fee voucher / challan", required: true },
    { id: "RESULT_CARD", label: "Result card", required: true },
    { id: "GUARDIAN_CNIC", label: "Guardian CNIC", required: false },
    { id: "UTILITY_BILL", label: "Utility bills", required: false },
    { id: "SUPPORTING", label: "Supporting documents", required: false },
    { id: "SCHOOL_VERIFICATION", label: "School verification", required: true },
    { id: "VOUCHER_VERIFICATION", label: "Voucher verification", required: true },
    {
      id: "GUARDIAN_VERIFICATION",
      label: "Guardian verification",
      required: true,
    },
    { id: "DUPLICATE_DETECTION", label: "Duplicate detection", required: true },
    { id: "FRAUD_DETECTION", label: "Fraud detection", required: true },
  ],
  createSchema: educationFeesCreateSchema,
  requiredDocKinds: FEE_REQUIRED_DOC_KINDS,
  docKindAliases: {
    FEE_VOUCHER: ["CHALLAN"],
    RESULT_CARD: ["MARKSHEET", "RESULT"],
    GUARDIAN_CNIC: ["CNIC"],
  },
  presentation: {
    storyHeading: "Student story",
    neverPaysTo: "student",
    browseCta: "Start a request",
    resolvePayeeName({ details, schoolName }) {
      return (
        (typeof details.institutionName === "string" && details.institutionName) ||
        schoolName ||
        "the school"
      );
    },
    resolveBeneficiaryName({ details, beneficiaryName }) {
      return (
        beneficiaryName ||
        (typeof details.studentName === "string" && details.studentName) ||
        "Beneficiary"
      );
    },
    resolveStory({ details, story, summary }) {
      return (
        story ||
        (typeof details.reason === "string" && details.reason) ||
        summary ||
        ""
      );
    },
    resolveInstitutionName({ details, schoolName }) {
      return (
        (typeof details.institutionName === "string" && details.institutionName) ||
        schoolName ||
        undefined
      );
    },
  },
  toPublicCard(view) {
    return {
      id: view.id,
      type: CampaignType.EDUCATION_FEES,
      title: view.title,
      summary: view.summary,
      slug: view.slug,
      goalAmount: view.goalAmount,
      raisedAmount: view.raisedAmount,
      status: view.status,
      beneficiaryName: view.beneficiary?.fullName ?? "",
      zakatEligible: view.zakatEligible,
      sadaqahEligible: view.sadaqahEligible,
    };
  },
  toCreateInput: toFeeCreateInput,
  async runRiskChecks(campaignId) {
    const risk = await runFeeRiskChecks(campaignId);
    return {
      duplicateFlags: risk.duplicateFlags,
      fraudFlags: risk.fraudFlags,
      suggestedChecklist: risk.suggestedChecklist as unknown as Record<
        string,
        unknown
      >,
    };
  },
  checklistBodySchema: z.object({
    type: z.literal("EDUCATION_FEES").optional(),
    checklist: z.object({
      schoolVerification: checkSchema,
      voucherVerification: checkSchema,
      guardianVerification: checkSchema,
      duplicateDetection: flagsSchema,
      fraudDetection: flagsSchema,
    }),
    markUnderReview: z.boolean().optional(),
  }),
  serializeChecklist(checklist) {
    return checklistToJson(checklist as FeeVerificationChecklist);
  },
  parseChecklist(raw) {
    return parseFeeChecklist(raw);
  },
  isChecklistComplete(checklist) {
    return feeChecklistComplete(checklist as FeeVerificationChecklist);
  },
  approvalIncompleteMessage:
    "Complete school, voucher, guardian, duplicate, and fraud checks before approval",
  buildFaq: buildFeeFaq,
  disbursementUi: "school",
  markDisbursementSent(input) {
    return markSentToSchool({
      campaignId: input.campaignId,
      adminId: input.adminId,
      amount: input.amount,
      schoolAccount: input.schoolAccount || input.payeeAccount,
      transferRef: input.transferRef,
    });
  },
  attachDisbursementReceipt(input) {
    if (!input.receiptUrl) {
      throw new Error("School receipt URL is required");
    }
    return uploadSchoolReceipt({
      campaignId: input.campaignId,
      adminId: input.adminId,
      receiptUrl: input.receiptUrl,
      receiptNote: input.notes,
    });
  },
};

/** @deprecated use educationFeesPlugin */
export const feeAssistancePlugin = educationFeesPlugin;
/** @deprecated use educationFeesCreateSchema */
export const feeCreateSchema = educationFeesCreateSchema;
