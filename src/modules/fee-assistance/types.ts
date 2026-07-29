/** Structured EDUCATION_FEES payload stored on Campaign.details */
export type EducationFeeDetails = {
  studentName: string;
  fatherName: string;
  guardianName: string;
  guardianPhone: string;
  guardianCnic: string;
  studentBForm: string;
  institutionName: string;
  classGrade: string;
  board: string;
  monthlyFee: number;
  outstandingFee: number;
  admissionFee: number;
  examFee: number;
  reason: string;
  familyIncome: number;
  schoolContact: string;
  principalContact: string;
  locationNote: string;
};

export type FeeVerificationChecklist = {
  schoolVerification: { done: boolean; notes: string };
  voucherVerification: { done: boolean; notes: string };
  guardianVerification: { done: boolean; notes: string };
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

export function emptyFeeChecklist(): FeeVerificationChecklist {
  return {
    schoolVerification: { done: false, notes: "" },
    voucherVerification: { done: false, notes: "" },
    guardianVerification: { done: false, notes: "" },
    duplicateDetection: { done: false, notes: "", flags: [] },
    fraudDetection: { done: false, notes: "", flags: [] },
  };
}

export function parseEducationFeeDetails(
  raw: unknown,
): EducationFeeDetails | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  if (typeof d.studentName !== "string") return null;
  return {
    studentName: String(d.studentName || ""),
    fatherName: String(d.fatherName || ""),
    guardianName: String(d.guardianName || ""),
    guardianPhone: String(d.guardianPhone || ""),
    guardianCnic: String(d.guardianCnic || ""),
    studentBForm: String(d.studentBForm || ""),
    institutionName: String(d.institutionName || ""),
    classGrade: String(d.classGrade || ""),
    board: String(d.board || ""),
    monthlyFee: Number(d.monthlyFee) || 0,
    outstandingFee: Number(d.outstandingFee) || 0,
    admissionFee: Number(d.admissionFee) || 0,
    examFee: Number(d.examFee) || 0,
    reason: String(d.reason || ""),
    familyIncome: Number(d.familyIncome) || 0,
    schoolContact: String(d.schoolContact || ""),
    principalContact: String(d.principalContact || ""),
    locationNote: String(d.locationNote || ""),
  };
}

export function feeGoalAmount(
  d: Pick<
    EducationFeeDetails,
    "monthlyFee" | "outstandingFee" | "admissionFee" | "examFee"
  >,
) {
  return Math.max(
    0,
    (d.monthlyFee || 0) +
      (d.outstandingFee || 0) +
      (d.admissionFee || 0) +
      (d.examFee || 0),
  );
}

export const FEE_REQUIRED_DOC_KINDS = [
  "FEE_VOUCHER",
  "RESULT_CARD",
] as const;

export const FEE_OPTIONAL_DOC_KINDS = [
  "GUARDIAN_CNIC",
  "UTILITY_BILL",
  "SUPPORTING",
] as const;
