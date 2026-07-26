-- Verified Assistance Platform shared engines

CREATE TABLE "AssistanceCase" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "slug" TEXT NOT NULL,
    "beneficiaryName" TEXT NOT NULL,
    "beneficiaryPhone" TEXT NOT NULL DEFAULT '',
    "goalAmount" INTEGER NOT NULL,
    "city" TEXT NOT NULL DEFAULT 'Karachi',
    "areaId" TEXT,
    "schoolId" TEXT,
    "requesterId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "submittedAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "AssistanceCase_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "VerificationRecord" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "checklist" JSONB,
    "reviewerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "VerificationRecord_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "goalAmount" INTEGER NOT NULL,
    "raisedAmount" INTEGER NOT NULL DEFAULT 0,
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Donation" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "donorId" TEXT,
    "donorName" TEXT NOT NULL DEFAULT '',
    "donorEmail" TEXT NOT NULL DEFAULT '',
    "amount" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "message" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Donation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "donationId" TEXT NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'BANK_TRANSFER',
    "amount" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'AWAITING_PROOF',
    "reference" TEXT NOT NULL DEFAULT '',
    "proofUrl" TEXT NOT NULL DEFAULT '',
    "providerPayload" JSONB,
    "confirmedById" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AssistanceDocument" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT '',
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssistanceDocument_pkey" PRIMARY KEY ("id")
);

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

CREATE TABLE "FeeCaseDetail" (
    "caseId" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "studentId" TEXT NOT NULL DEFAULT '',
    "feePeriod" TEXT NOT NULL DEFAULT '',
    "challanAmount" INTEGER NOT NULL,
    "institutionName" TEXT NOT NULL DEFAULT '',
    "program" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "FeeCaseDetail_pkey" PRIMARY KEY ("caseId")
);

CREATE TABLE "MedicalCaseDetail" (
    "caseId" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "relationToRequester" TEXT NOT NULL DEFAULT 'self',
    "hospital" TEXT NOT NULL DEFAULT '',
    "conditionSummary" TEXT NOT NULL DEFAULT '',
    "billAmount" INTEGER NOT NULL,
    "urgency" TEXT NOT NULL DEFAULT 'normal',

    CONSTRAINT "MedicalCaseDetail_pkey" PRIMARY KEY ("caseId")
);

CREATE UNIQUE INDEX "AssistanceCase_slug_key" ON "AssistanceCase"("slug");
CREATE INDEX "AssistanceCase_type_status_createdAt_idx" ON "AssistanceCase"("type", "status", "createdAt");
CREATE INDEX "AssistanceCase_requesterId_createdAt_idx" ON "AssistanceCase"("requesterId", "createdAt");
CREATE INDEX "AssistanceCase_status_createdAt_idx" ON "AssistanceCase"("status", "createdAt");
CREATE INDEX "AssistanceCase_areaId_idx" ON "AssistanceCase"("areaId");
CREATE INDEX "AssistanceCase_schoolId_idx" ON "AssistanceCase"("schoolId");

CREATE INDEX "VerificationRecord_caseId_createdAt_idx" ON "VerificationRecord"("caseId", "createdAt");
CREATE INDEX "VerificationRecord_status_createdAt_idx" ON "VerificationRecord"("status", "createdAt");
CREATE INDEX "VerificationRecord_reviewerId_idx" ON "VerificationRecord"("reviewerId");

CREATE UNIQUE INDEX "Campaign_caseId_key" ON "Campaign"("caseId");
CREATE INDEX "Campaign_status_createdAt_idx" ON "Campaign"("status", "createdAt");

CREATE INDEX "Donation_campaignId_status_createdAt_idx" ON "Donation"("campaignId", "status", "createdAt");
CREATE INDEX "Donation_donorId_createdAt_idx" ON "Donation"("donorId", "createdAt");
CREATE INDEX "Donation_status_createdAt_idx" ON "Donation"("status", "createdAt");

CREATE UNIQUE INDEX "Payment_donationId_key" ON "Payment"("donationId");
CREATE INDEX "Payment_status_createdAt_idx" ON "Payment"("status", "createdAt");
CREATE INDEX "Payment_method_status_idx" ON "Payment"("method", "status");

CREATE INDEX "AssistanceDocument_caseId_kind_idx" ON "AssistanceDocument"("caseId", "kind");

CREATE INDEX "NotificationOutbox_status_createdAt_idx" ON "NotificationOutbox"("status", "createdAt");
CREATE INDEX "NotificationOutbox_eventType_createdAt_idx" ON "NotificationOutbox"("eventType", "createdAt");

ALTER TABLE "AssistanceCase" ADD CONSTRAINT "AssistanceCase_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AssistanceCase" ADD CONSTRAINT "AssistanceCase_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AssistanceCase" ADD CONSTRAINT "AssistanceCase_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "VerificationRecord" ADD CONSTRAINT "VerificationRecord_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "AssistanceCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VerificationRecord" ADD CONSTRAINT "VerificationRecord_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "AssistanceCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Donation" ADD CONSTRAINT "Donation_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_donorId_fkey" FOREIGN KEY ("donorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "AssistanceDocument" ADD CONSTRAINT "AssistanceDocument_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "AssistanceCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FeeCaseDetail" ADD CONSTRAINT "FeeCaseDetail_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "AssistanceCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MedicalCaseDetail" ADD CONSTRAINT "MedicalCaseDetail_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "AssistanceCase"("id") ON DELETE CASCADE ON UPDATE CASCADE;
