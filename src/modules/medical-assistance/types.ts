/** Structured MEDICAL payload stored on Campaign.details */
export type MedicalCaseDetails = {
  patientName: string;
  guardianName: string;
  guardianPhone: string;
  age: number;
  gender: string;
  disease: string;
  hospitalName: string;
  doctorName: string;
  estimatedCost: number;
  requiredAmount: number;
  treatmentPlan: string;
  patientStory: string;
  patientCnic: string;
  payeePreference: "HOSPITAL" | "PHARMACY";
};

export type MedicalVerificationChecklist = {
  hospitalVerification: { done: boolean; notes: string };
  doctorVerification: { done: boolean; notes: string };
  medicalReportVerification: { done: boolean; notes: string };
  duplicateDetection: {
    done: boolean;
    notes: string;
    flags: string[];
  };
  fraudDetection: {
    done: boolean;
    notes: string;
    flags: string[];
  };
};

export type CompletionDoc = {
  kind: string;
  label?: string;
  url: string;
};

export function emptyMedicalChecklist(): MedicalVerificationChecklist {
  return {
    hospitalVerification: { done: false, notes: "" },
    doctorVerification: { done: false, notes: "" },
    medicalReportVerification: { done: false, notes: "" },
    duplicateDetection: { done: false, notes: "", flags: [] },
    fraudDetection: { done: false, notes: "", flags: [] },
  };
}

export function parseMedicalDetails(raw: unknown): MedicalCaseDetails | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  if (typeof d.patientName !== "string") return null;
  return {
    patientName: String(d.patientName || ""),
    guardianName: String(d.guardianName || ""),
    guardianPhone: String(d.guardianPhone || ""),
    age: Number(d.age) || 0,
    gender: String(d.gender || ""),
    disease: String(d.disease || d.conditionSummary || ""),
    hospitalName: String(d.hospitalName || d.hospital || ""),
    doctorName: String(d.doctorName || ""),
    estimatedCost: Number(d.estimatedCost || d.billAmount) || 0,
    requiredAmount: Number(d.requiredAmount || d.billAmount) || 0,
    treatmentPlan: String(d.treatmentPlan || ""),
    patientStory: String(d.patientStory || d.conditionSummary || ""),
    patientCnic: String(d.patientCnic || ""),
    payeePreference:
      d.payeePreference === "PHARMACY" ? "PHARMACY" : "HOSPITAL",
  };
}

export const MEDICAL_REQUIRED_DOC_KINDS = [
  "PRESCRIPTION",
  "MEDICAL_REPORT",
  "HOSPITAL_LETTER",
  "CNIC",
  "INCOME_PROOF",
] as const;

export const MEDICAL_OPTIONAL_DOC_KINDS = [
  "LAB_REPORT",
  "MEDICAL_IMAGE",
  "SUPPORTING",
] as const;

export const MEDICAL_COMPLETION_DOC_KINDS = [
  "INVOICE",
  "MEDICINE_BILL",
  "HOSPITAL_BILL",
  "DISCHARGE_SUMMARY",
  "TREATMENT_REPORT",
] as const;
