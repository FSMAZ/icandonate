-- Education Fee Assistance: document kinds, school disbursement, timeline events

ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'GUARDIAN_CNIC';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'STUDENT_B_FORM';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'FEE_VOUCHER';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'INCOME_PROOF';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'UTILITY_BILL';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'SUPPORTING';

ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'DISBURSED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'RECEIPT_UPLOADED';

ALTER TYPE "AuditEntityType" ADD VALUE IF NOT EXISTS 'DISBURSEMENT';

CREATE TYPE "DisbursementStatus" AS ENUM ('PENDING', 'SENT_TO_SCHOOL', 'RECEIPT_UPLOADED', 'VERIFIED', 'COMPLETED', 'FAILED');

CREATE TABLE "SchoolDisbursement" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "schoolId" TEXT,
    "amount" INTEGER NOT NULL,
    "status" "DisbursementStatus" NOT NULL DEFAULT 'PENDING',
    "schoolAccount" TEXT NOT NULL DEFAULT '',
    "transferRef" TEXT NOT NULL DEFAULT '',
    "receiptUrl" TEXT NOT NULL DEFAULT '',
    "receiptNote" TEXT NOT NULL DEFAULT '',
    "paidAt" TIMESTAMP(3),
    "receiptAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SchoolDisbursement_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SchoolDisbursement_campaignId_key" ON "SchoolDisbursement"("campaignId");
CREATE INDEX "SchoolDisbursement_status_createdAt_idx" ON "SchoolDisbursement"("status", "createdAt");
CREATE INDEX "SchoolDisbursement_schoolId_idx" ON "SchoolDisbursement"("schoolId");

ALTER TABLE "SchoolDisbursement" ADD CONSTRAINT "SchoolDisbursement_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SchoolDisbursement" ADD CONSTRAINT "SchoolDisbursement_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SchoolDisbursement" ADD CONSTRAINT "SchoolDisbursement_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
