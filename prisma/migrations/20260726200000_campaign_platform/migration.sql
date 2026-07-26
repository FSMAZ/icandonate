-- Replace AssistanceCase-centric tables with enum-driven Campaign platform.
-- Listing / School (institutions) / Area / User marketplace tables are unchanged.

-- Drop old assistance platform tables (safe if empty / pre-production)
DROP TABLE IF EXISTS "AssistanceDocument" CASCADE;
DROP TABLE IF EXISTS "FeeCaseDetail" CASCADE;
DROP TABLE IF EXISTS "MedicalCaseDetail" CASCADE;
DROP TABLE IF EXISTS "Payment" CASCADE;
DROP TABLE IF EXISTS "Donation" CASCADE;
DROP TABLE IF EXISTS "Campaign" CASCADE;
DROP TABLE IF EXISTS "VerificationRecord" CASCADE;
DROP TABLE IF EXISTS "AssistanceCase" CASCADE;
DROP TABLE IF EXISTS "NotificationOutbox" CASCADE;

-- Enums
CREATE TYPE "CampaignType" AS ENUM ('BOOK', 'EDUCATION_FEES', 'MEDICAL');
CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'PENDING_VERIFICATION', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'PUBLISHED', 'FUNDED', 'COMPLETED', 'CANCELLED', 'EXPIRED');
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'APPROVED', 'REJECTED');
CREATE TYPE "VerificationDocumentKind" AS ENUM ('CNIC', 'CHALLAN', 'MEDICAL_BILL', 'MEDICAL_REPORT', 'ENROLLMENT', 'OTHER');
CREATE TYPE "DonationStatus" AS ENUM ('PENDING', 'PARTIAL', 'CONFIRMED', 'FAILED', 'REFUNDED', 'CANCELLED');
CREATE TYPE "DonationFrequency" AS ENUM ('ONE_TIME', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY');
CREATE TYPE "PaymentGateway" AS ENUM ('BANK_TRANSFER', 'JAZZCASH', 'EASYPAISA', 'STRIPE', 'OTHER');
CREATE TYPE "PaymentStatus" AS ENUM ('CREATED', 'AWAITING_PROOF', 'UNDER_REVIEW', 'AUTHORIZED', 'CAPTURED', 'CONFIRMED', 'FAILED', 'REFUNDED', 'CANCELLED');
CREATE TYPE "ReceiptStatus" AS ENUM ('ISSUED', 'VOID');
CREATE TYPE "CampaignMediaKind" AS ENUM ('IMAGE', 'VIDEO', 'DOCUMENT');
CREATE TYPE "TimelineEventType" AS ENUM ('CREATED', 'SUBMITTED', 'STATUS_CHANGED', 'VERIFIED', 'PUBLISHED', 'DONATION_RECEIVED', 'FUNDED', 'UPDATE_POSTED', 'EXPIRED', 'CANCELLED', 'NOTE');
CREATE TYPE "AuditEntityType" AS ENUM ('CAMPAIGN', 'VERIFICATION', 'DONATION', 'PAYMENT', 'BENEFICIARY', 'USER', 'OTHER');

CREATE TABLE "CampaignCategory" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "type" "CampaignType" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CampaignCategory_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CampaignCategory_slug_key" ON "CampaignCategory"("slug");
CREATE INDEX "CampaignCategory_type_isActive_idx" ON "CampaignCategory"("type", "isActive");

CREATE TABLE "Beneficiary" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "cnicMasked" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT 'Karachi',
    "areaId" TEXT,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Beneficiary_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Beneficiary_fullName_idx" ON "Beneficiary"("fullName");
CREATE INDEX "Beneficiary_areaId_idx" ON "Beneficiary"("areaId");

CREATE TABLE "Hospital" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT 'Karachi',
    "areaId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Hospital_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Hospital_name_idx" ON "Hospital"("name");
CREATE INDEX "Hospital_city_isActive_idx" ON "Hospital"("city", "isActive");
CREATE INDEX "Hospital_areaId_idx" ON "Hospital"("areaId");

CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "type" "CampaignType" NOT NULL,
    "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "categoryId" TEXT,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "story" TEXT NOT NULL DEFAULT '',
    "details" JSONB,
    "slug" TEXT NOT NULL,
    "goalAmount" INTEGER NOT NULL,
    "raisedAmount" INTEGER NOT NULL DEFAULT 0,
    "allowPartialDonations" BOOLEAN NOT NULL DEFAULT true,
    "allowAnonymousDonations" BOOLEAN NOT NULL DEFAULT true,
    "allowRecurringDonations" BOOLEAN NOT NULL DEFAULT false,
    "zakatEligible" BOOLEAN NOT NULL DEFAULT false,
    "sadaqahEligible" BOOLEAN NOT NULL DEFAULT true,
    "currency" TEXT NOT NULL DEFAULT 'PKR',
    "city" TEXT NOT NULL DEFAULT 'Karachi',
    "areaId" TEXT,
    "schoolId" TEXT,
    "hospitalId" TEXT,
    "beneficiaryId" TEXT,
    "creatorId" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "fundedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Campaign_slug_key" ON "Campaign"("slug");
CREATE INDEX "Campaign_type_status_createdAt_idx" ON "Campaign"("type", "status", "createdAt");
CREATE INDEX "Campaign_status_expiresAt_idx" ON "Campaign"("status", "expiresAt");
CREATE INDEX "Campaign_creatorId_createdAt_idx" ON "Campaign"("creatorId", "createdAt");
CREATE INDEX "Campaign_categoryId_idx" ON "Campaign"("categoryId");
CREATE INDEX "Campaign_schoolId_idx" ON "Campaign"("schoolId");
CREATE INDEX "Campaign_hospitalId_idx" ON "Campaign"("hospitalId");
CREATE INDEX "Campaign_beneficiaryId_idx" ON "Campaign"("beneficiaryId");
CREATE INDEX "Campaign_zakatEligible_status_idx" ON "Campaign"("zakatEligible", "status");
CREATE INDEX "Campaign_sadaqahEligible_status_idx" ON "Campaign"("sadaqahEligible", "status");

CREATE TABLE "Verification" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT NOT NULL DEFAULT '',
    "checklist" JSONB,
    "reviewerId" TEXT,
    "submittedAt" TIMESTAMP(3),
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Verification_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Verification_campaignId_key" ON "Verification"("campaignId");
CREATE INDEX "Verification_status_createdAt_idx" ON "Verification"("status", "createdAt");
CREATE INDEX "Verification_reviewerId_idx" ON "Verification"("reviewerId");

CREATE TABLE "VerificationDocument" (
    "id" TEXT NOT NULL,
    "verificationId" TEXT NOT NULL,
    "kind" "VerificationDocumentKind" NOT NULL,
    "label" TEXT NOT NULL DEFAULT '',
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VerificationDocument_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "VerificationDocument_verificationId_kind_idx" ON "VerificationDocument"("verificationId", "kind");

CREATE TABLE "Donation" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "donorId" TEXT,
    "donorName" TEXT NOT NULL DEFAULT '',
    "donorEmail" TEXT NOT NULL DEFAULT '',
    "amount" INTEGER NOT NULL,
    "amountPaid" INTEGER NOT NULL DEFAULT 0,
    "status" "DonationStatus" NOT NULL DEFAULT 'PENDING',
    "isAnonymous" BOOLEAN NOT NULL DEFAULT false,
    "isZakat" BOOLEAN NOT NULL DEFAULT false,
    "isSadaqah" BOOLEAN NOT NULL DEFAULT false,
    "frequency" "DonationFrequency" NOT NULL DEFAULT 'ONE_TIME',
    "nextChargeAt" TIMESTAMP(3),
    "recurringActive" BOOLEAN NOT NULL DEFAULT false,
    "message" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Donation_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Donation_campaignId_status_createdAt_idx" ON "Donation"("campaignId", "status", "createdAt");
CREATE INDEX "Donation_donorId_createdAt_idx" ON "Donation"("donorId", "createdAt");
CREATE INDEX "Donation_status_createdAt_idx" ON "Donation"("status", "createdAt");
CREATE INDEX "Donation_frequency_recurringActive_nextChargeAt_idx" ON "Donation"("frequency", "recurringActive", "nextChargeAt");

CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "donationId" TEXT NOT NULL,
    "gateway" "PaymentGateway" NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'CREATED',
    "externalId" TEXT NOT NULL DEFAULT '',
    "reference" TEXT NOT NULL DEFAULT '',
    "proofUrl" TEXT NOT NULL DEFAULT '',
    "providerPayload" JSONB,
    "confirmedById" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Payment_donationId_status_idx" ON "Payment"("donationId", "status");
CREATE INDEX "Payment_gateway_status_idx" ON "Payment"("gateway", "status");
CREATE INDEX "Payment_status_createdAt_idx" ON "Payment"("status", "createdAt");
CREATE INDEX "Payment_externalId_idx" ON "Payment"("externalId");

CREATE TABLE "Receipt" (
    "id" TEXT NOT NULL,
    "donationId" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "receiptNo" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" "ReceiptStatus" NOT NULL DEFAULT 'ISSUED',
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pdfUrl" TEXT NOT NULL DEFAULT '',
    "meta" JSONB,
    CONSTRAINT "Receipt_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Receipt_paymentId_key" ON "Receipt"("paymentId");
CREATE UNIQUE INDEX "Receipt_receiptNo_key" ON "Receipt"("receiptNo");
CREATE INDEX "Receipt_donationId_idx" ON "Receipt"("donationId");
CREATE INDEX "Receipt_issuedAt_idx" ON "Receipt"("issuedAt");

CREATE TABLE "CampaignTimeline" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "eventType" "TimelineEventType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CampaignTimeline_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CampaignTimeline_campaignId_createdAt_idx" ON "CampaignTimeline"("campaignId", "createdAt");
CREATE INDEX "CampaignTimeline_eventType_createdAt_idx" ON "CampaignTimeline"("eventType", "createdAt");

CREATE TABLE "CampaignUpdate" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "authorId" TEXT,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CampaignUpdate_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CampaignUpdate_campaignId_createdAt_idx" ON "CampaignUpdate"("campaignId", "createdAt");
CREATE INDEX "CampaignUpdate_authorId_idx" ON "CampaignUpdate"("authorId");

CREATE TABLE "CampaignMedia" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "kind" "CampaignMediaKind" NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CampaignMedia_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CampaignMedia_campaignId_sortOrder_idx" ON "CampaignMedia"("campaignId", "sortOrder");

CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "entityType" "AuditEntityType" NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "actorId" TEXT,
    "before" JSONB,
    "after" JSONB,
    "ip" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AuditLog_entityType_entityId_createdAt_idx" ON "AuditLog"("entityType", "entityId", "createdAt");
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");

CREATE TABLE "NotificationOutbox" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "channel" TEXT NOT NULL DEFAULT 'email',
    "recipient" TEXT NOT NULL,
    "subject" TEXT NOT NULL DEFAULT '',
    "body" TEXT NOT NULL,
    "payload" JSONB,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    CONSTRAINT "NotificationOutbox_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "NotificationOutbox_status_createdAt_idx" ON "NotificationOutbox"("status", "createdAt");
CREATE INDEX "NotificationOutbox_eventType_createdAt_idx" ON "NotificationOutbox"("eventType", "createdAt");

-- Foreign keys
ALTER TABLE "Beneficiary" ADD CONSTRAINT "Beneficiary_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Hospital" ADD CONSTRAINT "Hospital_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "CampaignCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_beneficiaryId_fkey" FOREIGN KEY ("beneficiaryId") REFERENCES "Beneficiary"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Verification" ADD CONSTRAINT "Verification_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Verification" ADD CONSTRAINT "Verification_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "VerificationDocument" ADD CONSTRAINT "VerificationDocument_verificationId_fkey" FOREIGN KEY ("verificationId") REFERENCES "Verification"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Donation" ADD CONSTRAINT "Donation_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_donorId_fkey" FOREIGN KEY ("donorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CampaignTimeline" ADD CONSTRAINT "CampaignTimeline_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CampaignUpdate" ADD CONSTRAINT "CampaignUpdate_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CampaignUpdate" ADD CONSTRAINT "CampaignUpdate_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CampaignMedia" ADD CONSTRAINT "CampaignMedia_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed categories (enum-driven; plugins resolve by CampaignType)
INSERT INTO "CampaignCategory" ("id", "slug", "name", "description", "type", "isActive", "sortOrder", "createdAt") VALUES
  ('cat_book', 'book', 'Book Support', 'Book donation & textbook campaigns', 'BOOK', true, 10, CURRENT_TIMESTAMP),
  ('cat_education_fees', 'education-fees', 'Education Fees', 'School and college fee assistance', 'EDUCATION_FEES', true, 20, CURRENT_TIMESTAMP),
  ('cat_medical', 'medical', 'Medical', 'Hospital and treatment assistance', 'MEDICAL', true, 30, CURRENT_TIMESTAMP);
