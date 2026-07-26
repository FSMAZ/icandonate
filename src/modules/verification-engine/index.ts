/**
 * Universal Verification Engine — every campaign passes through the same stages.
 *
 * Stages: Submitted → Documents Received → Identity Verified → Institution Verified
 * → Fraud Check → Manual Review → Approved | Rejected | Needs More Information
 *
 * Admin sees stages, reviewers, comments, attachments, activity logs.
 * Public sees only approved, public-visible stage timeline.
 */

export {
  startVerificationPipeline,
  completeVerificationStage,
  requestMoreInformation,
  finalizeVerification,
  getAdminVerification,
  getPublicVerificationTimeline,
  listAdminVerifications,
} from "./engine";
export {
  PROGRESSIVE_STAGES,
  TERMINAL_STAGES,
  ALL_VERIFICATION_STAGES,
  STAGE_LABELS,
  nextProgressiveStage,
  isTerminalStage,
} from "./stages";
