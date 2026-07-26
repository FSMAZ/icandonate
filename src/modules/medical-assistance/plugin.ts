import { CampaignType } from "@prisma/client";
import { z } from "zod";
import type {
  AssistanceTypeDefinition,
  CampaignFaqItem,
} from "@/modules/shared/domain/plugin";
import { sharedCampaignFaq } from "@/modules/shared/domain/plugin";
import type { CreateCampaignInput } from "@/modules/shared/application/campaign-create-service";
import {
  MEDICAL_OPTIONAL_DOC_KINDS,
  MEDICAL_REQUIRED_DOC_KINDS,
  type MedicalVerificationChecklist,
} from "./types";
import {
  medicalChecklistComplete,
  medicalChecklistToJson,
  parseMedicalChecklist,
  runMedicalRiskChecks,
} from "./verification-checks";
import {
  markSentToMedicalPayee,
  uploadMedicalCompletionDocs,
} from "./disbursement-service";

const docSchema = z.object({
  kind: z.string().min(2),
  label: z.string().optional(),
  url: z.string().url(),
});

const checkSchema = z.object({
  done: z.boolean(),
  notes: z.string().max(800).optional().default(""),
});

const flagsSchema = checkSchema.extend({
  flags: z.array(z.string()).optional().default([]),
});

export const medicalCreateSchema = z
  .object({
    patientName: z.string().trim().min(2).max(120),
    guardianName: z.string().trim().min(2).max(120),
    guardianPhone: z.string().trim().min(10).max(20),
    age: z.number().int().min(0).max(120),
    gender: z.enum(["male", "female", "other"]),
    disease: z.string().trim().min(2).max(200),
    hospitalName: z.string().trim().min(2).max(160),
    doctorName: z.string().trim().min(2).max(120),
    estimatedCost: z.number().int().min(500),
    requiredAmount: z.number().int().min(500),
    treatmentPlan: z.string().trim().min(20).max(4000),
    patientStory: z.string().trim().min(20).max(4000),
    patientCnic: z
      .string()
      .trim()
      .regex(/^\d{5}-\d{7}-\d$/, "CNIC format: 12345-1234567-1"),
    payeePreference: z.enum(["HOSPITAL", "PHARMACY"]).default("HOSPITAL"),
    areaId: z.string().optional().nullable(),
    zakatEligible: z.boolean().optional(),
    sadaqahEligible: z.boolean().optional(),
    expiresAt: z.string().datetime().optional().nullable(),
    documents: z.array(docSchema).min(5, "Upload required medical documents"),
  })
  .superRefine((data, ctx) => {
    if (data.requiredAmount > data.estimatedCost * 1.1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Required amount cannot exceed estimated cost by more than 10%",
        path: ["requiredAmount"],
      });
    }
    const kinds = new Set(data.documents.map((d) => d.kind.toUpperCase()));
    for (const kind of MEDICAL_REQUIRED_DOC_KINDS) {
      if (!kinds.has(kind) && !(kind === "CNIC" && kinds.has("GUARDIAN_CNIC"))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Missing required document: ${kind}`,
          path: ["documents"],
        });
      }
    }
    void MEDICAL_OPTIONAL_DOC_KINDS;
  });

type MedicalCreate = z.infer<typeof medicalCreateSchema>;

function toMedicalCreateInput(
  parsed: unknown,
  creatorId: string,
): CreateCampaignInput {
  const d = parsed as MedicalCreate;
  const story = [
    d.patientStory,
    `Diagnosis / condition: ${d.disease}.`,
    `Treatment plan: ${d.treatmentPlan}`,
    `Care at ${d.hospitalName} under ${d.doctorName}.`,
    "Donations are paid directly to the hospital or pharmacy — never to the patient.",
  ].join("\n\n");

  return {
    type: CampaignType.MEDICAL,
    creatorId,
    title: `Medical assistance for ${d.patientName} — ${d.disease}`,
    summary: `Help cover verified treatment costs for ${d.patientName} at ${d.hospitalName}.`,
    story,
    beneficiaryName: d.patientName,
    beneficiaryPhone: d.guardianPhone,
    goalAmount: d.requiredAmount,
    areaId: d.areaId,
    hospitalName: d.hospitalName,
    zakatEligible: d.zakatEligible ?? true,
    sadaqahEligible: d.sadaqahEligible ?? true,
    expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
    details: {
      patientName: d.patientName,
      guardianName: d.guardianName,
      guardianPhone: d.guardianPhone,
      age: d.age,
      gender: d.gender,
      disease: d.disease,
      hospitalName: d.hospitalName,
      doctorName: d.doctorName,
      estimatedCost: d.estimatedCost,
      requiredAmount: d.requiredAmount,
      treatmentPlan: d.treatmentPlan,
      patientStory: d.patientStory,
      patientCnic: d.patientCnic,
      payeePreference: d.payeePreference,
    },
    documents: d.documents,
  };
}

function buildMedicalFaq(ctx: {
  institutionName?: string;
  payeeLabel?: string;
}): CampaignFaqItem[] {
  const payee =
    ctx.payeeLabel || ctx.institutionName || "the hospital or pharmacy";
  return [
    {
      question: "Who receives medical assistance?",
      answer: `Verified medical assistance is paid to ${payee}. Patients and families never receive cash transfers.`,
    },
    ...sharedCampaignFaq(payee),
    {
      question: "What closes a medical campaign?",
      answer:
        "Treatment documentation such as hospital invoices, medicine bills, discharge summaries, or treatment reports after disbursement.",
    },
  ];
}

export const medicalCampaignPlugin: AssistanceTypeDefinition = {
  type: CampaignType.MEDICAL,
  label: "Medical Assistance",
  description:
    "Verified treatment support — donations go to the hospital or pharmacy, never to the patient.",
  enabled: true,
  usesCampaignEngine: true,
  href: "/assist/medical",
  newHref: "/assist/medical/new",
  categorySlug: "medical",
  verificationChecklist: [
    { id: "PRESCRIPTION", label: "Prescription", required: true },
    { id: "MEDICAL_REPORT", label: "Medical reports", required: true },
    { id: "LAB_REPORT", label: "Lab reports", required: false },
    { id: "HOSPITAL_LETTER", label: "Hospital letter", required: true },
    { id: "CNIC", label: "CNIC", required: true },
    { id: "INCOME_PROOF", label: "Income proof", required: true },
    { id: "MEDICAL_IMAGE", label: "Medical images", required: false },
    {
      id: "HOSPITAL_VERIFICATION",
      label: "Hospital verification",
      required: true,
    },
    { id: "DOCTOR_VERIFICATION", label: "Doctor verification", required: true },
    {
      id: "MEDICAL_REPORT_VERIFICATION",
      label: "Medical report verification",
      required: true,
    },
    { id: "DUPLICATE_DETECTION", label: "Duplicate detection", required: true },
    { id: "FRAUD_DETECTION", label: "Fraud detection", required: true },
  ],
  createSchema: medicalCreateSchema,
  requiredDocKinds: MEDICAL_REQUIRED_DOC_KINDS,
  docKindAliases: {
    CNIC: ["GUARDIAN_CNIC"],
  },
  presentation: {
    storyHeading: "Patient story",
    neverPaysTo: "patient",
    browseCta: "Request medical help",
    resolvePayeeName({ details, hospitalName }) {
      return (
        (typeof details.hospitalName === "string" && details.hospitalName) ||
        hospitalName ||
        "hospital / pharmacy"
      );
    },
    resolveBeneficiaryName({ details, beneficiaryName }) {
      return (
        beneficiaryName ||
        (typeof details.patientName === "string" && details.patientName) ||
        "Beneficiary"
      );
    },
    resolveStory({ details, story, summary }) {
      return (
        story ||
        (typeof details.patientStory === "string" && details.patientStory) ||
        summary ||
        ""
      );
    },
    resolveInstitutionName({ details, hospitalName }) {
      return (
        (typeof details.hospitalName === "string" && details.hospitalName) ||
        hospitalName ||
        undefined
      );
    },
    resolvePayeeLabel({ details, institutionName }) {
      const pref = String(details.payeePreference || "hospital").toLowerCase();
      return institutionName || pref;
    },
  },
  toPublicCard(view) {
    return {
      id: view.id,
      type: CampaignType.MEDICAL,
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
  toCreateInput: toMedicalCreateInput,
  async runRiskChecks(campaignId) {
    const risk = await runMedicalRiskChecks(campaignId);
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
    type: z.literal("MEDICAL").optional(),
    checklist: z.object({
      hospitalVerification: checkSchema,
      doctorVerification: checkSchema,
      medicalReportVerification: checkSchema,
      duplicateDetection: flagsSchema,
      fraudDetection: flagsSchema,
    }),
    markUnderReview: z.boolean().optional(),
  }),
  serializeChecklist(checklist) {
    return medicalChecklistToJson(checklist as MedicalVerificationChecklist);
  },
  parseChecklist(raw) {
    return parseMedicalChecklist(raw);
  },
  isChecklistComplete(checklist) {
    return medicalChecklistComplete(checklist as MedicalVerificationChecklist);
  },
  approvalIncompleteMessage:
    "Complete hospital, doctor, medical report, duplicate, and fraud checks before approval",
  buildFaq: buildMedicalFaq,
  disbursementUi: "medical_payee",
  markDisbursementSent(input) {
    return markSentToMedicalPayee({
      campaignId: input.campaignId,
      adminId: input.adminId,
      amount: input.amount,
      payeeType: input.payeeType,
      payeeName: input.payeeName,
      payeeAccount: input.payeeAccount,
      transferRef: input.transferRef,
    });
  },
  attachDisbursementReceipt(input) {
    let documents = input.documents ?? [];
    if (!documents.length && input.receiptUrl) {
      documents = [
        {
          kind: "HOSPITAL_BILL",
          label: "Hospital bill",
          url: input.receiptUrl,
        },
        {
          kind: "TREATMENT_REPORT",
          label: "Treatment report",
          url: input.receiptUrl,
        },
      ];
    }
    return uploadMedicalCompletionDocs({
      campaignId: input.campaignId,
      adminId: input.adminId,
      documents,
      receiptNote: input.notes,
    });
  },
};

/** @deprecated use medicalCampaignPlugin */
export const medicalAssistancePlugin = medicalCampaignPlugin;
