import { VerificationStageKind } from "@prisma/client";

/** Progressive pipeline order (before terminal outcomes). */
export const PROGRESSIVE_STAGES: VerificationStageKind[] = [
  VerificationStageKind.SUBMITTED,
  VerificationStageKind.DOCUMENTS_RECEIVED,
  VerificationStageKind.IDENTITY_VERIFIED,
  VerificationStageKind.INSTITUTION_VERIFIED,
  VerificationStageKind.FRAUD_CHECK,
  VerificationStageKind.MANUAL_REVIEW,
];

export const TERMINAL_STAGES: VerificationStageKind[] = [
  VerificationStageKind.APPROVED,
  VerificationStageKind.REJECTED,
  VerificationStageKind.NEEDS_MORE_INFORMATION,
];

export const ALL_VERIFICATION_STAGES = Object.values(
  VerificationStageKind,
) as VerificationStageKind[];

export const STAGE_LABELS: Record<VerificationStageKind, string> = {
  SUBMITTED: "Submitted",
  DOCUMENTS_RECEIVED: "Documents received",
  IDENTITY_VERIFIED: "Identity verified",
  INSTITUTION_VERIFIED: "Institution verified",
  FRAUD_CHECK: "Fraud check",
  MANUAL_REVIEW: "Manual review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  NEEDS_MORE_INFORMATION: "Needs more information",
};

export function nextProgressiveStage(
  current: VerificationStageKind,
): VerificationStageKind | null {
  const idx = PROGRESSIVE_STAGES.indexOf(current);
  if (idx < 0) return null;
  return PROGRESSIVE_STAGES[idx + 1] ?? null;
}

export function isTerminalStage(stage: VerificationStageKind) {
  return TERMINAL_STAGES.includes(stage);
}
