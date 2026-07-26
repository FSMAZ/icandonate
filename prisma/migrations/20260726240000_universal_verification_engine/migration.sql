-- Universal verification engine: stages, attachments, activity logs

ALTER TYPE "VerificationStatus" ADD VALUE IF NOT EXISTS 'NEEDS_MORE_INFORMATION';

CREATE TYPE "VerificationStageKind" AS ENUM (
  'SUBMITTED',
  'DOCUMENTS_RECEIVED',
  'IDENTITY_VERIFIED',
  'INSTITUTION_VERIFIED',
  'FRAUD_CHECK',
  'MANUAL_REVIEW',
  'APPROVED',
  'REJECTED',
  'NEEDS_MORE_INFORMATION'
);

CREATE TYPE "VerificationStageResult" AS ENUM (
  'PENDING',
  'PASSED',
  'FAILED',
  'SKIPPED',
  'INFO_REQUESTED'
);

ALTER TABLE "Verification" ADD COLUMN IF NOT EXISTS "currentStage" "VerificationStageKind" NOT NULL DEFAULT 'SUBMITTED';
CREATE INDEX IF NOT EXISTS "Verification_currentStage_status_idx" ON "Verification"("currentStage", "status");

CREATE TABLE IF NOT EXISTS "VerificationStageEntry" (
    "id" TEXT NOT NULL,
    "verificationId" TEXT NOT NULL,
    "stage" "VerificationStageKind" NOT NULL,
    "result" "VerificationStageResult" NOT NULL DEFAULT 'PENDING',
    "reviewerId" TEXT,
    "comment" TEXT NOT NULL DEFAULT '',
    "publicComment" TEXT NOT NULL DEFAULT '',
    "completedAt" TIMESTAMP(3),
    "visibleToPublic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "VerificationStageEntry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "VerificationStageEntry_verificationId_stage_key" ON "VerificationStageEntry"("verificationId", "stage");
CREATE INDEX IF NOT EXISTS "VerificationStageEntry_verificationId_completedAt_idx" ON "VerificationStageEntry"("verificationId", "completedAt");
CREATE INDEX IF NOT EXISTS "VerificationStageEntry_stage_result_idx" ON "VerificationStageEntry"("stage", "result");
CREATE INDEX IF NOT EXISTS "VerificationStageEntry_visibleToPublic_idx" ON "VerificationStageEntry"("visibleToPublic");

CREATE TABLE IF NOT EXISTS "VerificationStageAttachment" (
    "id" TEXT NOT NULL,
    "stageId" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT '',
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VerificationStageAttachment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "VerificationStageAttachment_stageId_idx" ON "VerificationStageAttachment"("stageId");

CREATE TABLE IF NOT EXISTS "VerificationActivityLog" (
    "id" TEXT NOT NULL,
    "verificationId" TEXT NOT NULL,
    "stage" "VerificationStageKind",
    "action" TEXT NOT NULL,
    "message" TEXT NOT NULL DEFAULT '',
    "meta" JSONB,
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VerificationActivityLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "VerificationActivityLog_verificationId_createdAt_idx" ON "VerificationActivityLog"("verificationId", "createdAt");
CREATE INDEX IF NOT EXISTS "VerificationActivityLog_stage_createdAt_idx" ON "VerificationActivityLog"("stage", "createdAt");
CREATE INDEX IF NOT EXISTS "VerificationActivityLog_action_createdAt_idx" ON "VerificationActivityLog"("action", "createdAt");

ALTER TABLE "VerificationStageEntry" DROP CONSTRAINT IF EXISTS "VerificationStageEntry_verificationId_fkey";
ALTER TABLE "VerificationStageEntry" ADD CONSTRAINT "VerificationStageEntry_verificationId_fkey" FOREIGN KEY ("verificationId") REFERENCES "Verification"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VerificationStageEntry" DROP CONSTRAINT IF EXISTS "VerificationStageEntry_reviewerId_fkey";
ALTER TABLE "VerificationStageEntry" ADD CONSTRAINT "VerificationStageEntry_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "VerificationStageAttachment" DROP CONSTRAINT IF EXISTS "VerificationStageAttachment_stageId_fkey";
ALTER TABLE "VerificationStageAttachment" ADD CONSTRAINT "VerificationStageAttachment_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "VerificationStageEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "VerificationActivityLog" DROP CONSTRAINT IF EXISTS "VerificationActivityLog_verificationId_fkey";
ALTER TABLE "VerificationActivityLog" ADD CONSTRAINT "VerificationActivityLog_verificationId_fkey" FOREIGN KEY ("verificationId") REFERENCES "Verification"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VerificationActivityLog" DROP CONSTRAINT IF EXISTS "VerificationActivityLog_actorId_fkey";
ALTER TABLE "VerificationActivityLog" ADD CONSTRAINT "VerificationActivityLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
