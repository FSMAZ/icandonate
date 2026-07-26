-- Medical Assistance module: docs, payee enum, hospital/pharmacy disbursement

ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'PRESCRIPTION';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'LAB_REPORT';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'HOSPITAL_LETTER';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'MEDICAL_IMAGE';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'INVOICE';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'MEDICINE_BILL';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'HOSPITAL_BILL';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'DISCHARGE_SUMMARY';
ALTER TYPE "VerificationDocumentKind" ADD VALUE IF NOT EXISTS 'TREATMENT_REPORT';

ALTER TYPE "DisbursementStatus" ADD VALUE IF NOT EXISTS 'SENT_TO_HOSPITAL';
ALTER TYPE "DisbursementStatus" ADD VALUE IF NOT EXISTS 'SENT_TO_PHARMACY';

ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'TREATMENT_UPDATE';

CREATE TYPE "MedicalPayee" AS ENUM ('HOSPITAL', 'PHARMACY');

CREATE TABLE "MedicalDisbursement" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "hospitalId" TEXT,
    "payeeType" "MedicalPayee" NOT NULL DEFAULT 'HOSPITAL',
    "payeeName" TEXT NOT NULL DEFAULT '',
    "amount" INTEGER NOT NULL,
    "status" "DisbursementStatus" NOT NULL DEFAULT 'PENDING',
    "payeeAccount" TEXT NOT NULL DEFAULT '',
    "transferRef" TEXT NOT NULL DEFAULT '',
    "completionDocs" JSONB,
    "receiptNote" TEXT NOT NULL DEFAULT '',
    "paidAt" TIMESTAMP(3),
    "receiptAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MedicalDisbursement_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MedicalDisbursement_campaignId_key" ON "MedicalDisbursement"("campaignId");
CREATE INDEX "MedicalDisbursement_status_createdAt_idx" ON "MedicalDisbursement"("status", "createdAt");
CREATE INDEX "MedicalDisbursement_hospitalId_idx" ON "MedicalDisbursement"("hospitalId");
CREATE INDEX "MedicalDisbursement_payeeType_status_idx" ON "MedicalDisbursement"("payeeType", "status");

ALTER TABLE "MedicalDisbursement" ADD CONSTRAINT "MedicalDisbursement_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MedicalDisbursement" ADD CONSTRAINT "MedicalDisbursement_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MedicalDisbursement" ADD CONSTRAINT "MedicalDisbursement_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
