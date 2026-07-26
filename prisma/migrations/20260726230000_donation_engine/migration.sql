-- Shared Donation Engine: corporate gifts, refunds, logs, webhooks, shares, tax receipts

ALTER TYPE "PaymentGateway" ADD VALUE IF NOT EXISTS 'PAYFAST';

ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'PENDING';

CREATE TYPE "ReceiptKind" AS ENUM ('DONATION', 'TAX');
CREATE TYPE "RefundStatus" AS ENUM ('REQUESTED', 'APPROVED', 'PROCESSING', 'COMPLETED', 'REJECTED', 'FAILED');
CREATE TYPE "WebhookEventStatus" AS ENUM ('PENDING', 'PROCESSED', 'FAILED', 'IGNORED');
CREATE TYPE "PaymentLogLevel" AS ENUM ('INFO', 'WARN', 'ERROR');
CREATE TYPE "ShareChannel" AS ENUM ('LINK', 'WHATSAPP', 'FACEBOOK', 'TWITTER', 'EMAIL', 'OTHER');

-- Donation corporate fields
ALTER TABLE "Donation" ADD COLUMN IF NOT EXISTS "donorPhone" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Donation" ADD COLUMN IF NOT EXISTS "isCorporate" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Donation" ADD COLUMN IF NOT EXISTS "organizationName" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Donation" ADD COLUMN IF NOT EXISTS "taxId" TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS "Donation_isCorporate_createdAt_idx" ON "Donation"("isCorporate", "createdAt");

-- Payment failure / checkout fields
ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "failureCode" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "failureMessage" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "checkoutUrl" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "failedAt" TIMESTAMP(3);

-- Receipt: support donation + tax kinds (drop old unique on paymentId only)
ALTER TABLE "Receipt" DROP CONSTRAINT IF EXISTS "Receipt_paymentId_key";
ALTER TABLE "Receipt" ADD COLUMN IF NOT EXISTS "kind" "ReceiptKind" NOT NULL DEFAULT 'DONATION';
ALTER TABLE "Receipt" ADD COLUMN IF NOT EXISTS "taxYear" INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS "Receipt_paymentId_kind_key" ON "Receipt"("paymentId", "kind");
CREATE INDEX IF NOT EXISTS "Receipt_kind_issuedAt_idx" ON "Receipt"("kind", "issuedAt");

CREATE TABLE IF NOT EXISTS "Refund" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "donationId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "status" "RefundStatus" NOT NULL DEFAULT 'REQUESTED',
    "externalId" TEXT NOT NULL DEFAULT '',
    "requestedById" TEXT,
    "processedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    CONSTRAINT "Refund_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Refund_paymentId_status_idx" ON "Refund"("paymentId", "status");
CREATE INDEX IF NOT EXISTS "Refund_donationId_status_idx" ON "Refund"("donationId", "status");
CREATE INDEX IF NOT EXISTS "Refund_status_createdAt_idx" ON "Refund"("status", "createdAt");

CREATE TABLE IF NOT EXISTS "PaymentLog" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT,
    "donationId" TEXT,
    "gateway" "PaymentGateway",
    "event" TEXT NOT NULL,
    "level" "PaymentLogLevel" NOT NULL DEFAULT 'INFO',
    "message" TEXT NOT NULL DEFAULT '',
    "payload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PaymentLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PaymentLog_paymentId_createdAt_idx" ON "PaymentLog"("paymentId", "createdAt");
CREATE INDEX IF NOT EXISTS "PaymentLog_donationId_createdAt_idx" ON "PaymentLog"("donationId", "createdAt");
CREATE INDEX IF NOT EXISTS "PaymentLog_gateway_createdAt_idx" ON "PaymentLog"("gateway", "createdAt");
CREATE INDEX IF NOT EXISTS "PaymentLog_event_createdAt_idx" ON "PaymentLog"("event", "createdAt");

CREATE TABLE IF NOT EXISTS "PaymentWebhookEvent" (
    "id" TEXT NOT NULL,
    "gateway" "PaymentGateway" NOT NULL,
    "externalEventId" TEXT NOT NULL DEFAULT '',
    "eventType" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "WebhookEventStatus" NOT NULL DEFAULT 'PENDING',
    "paymentId" TEXT,
    "error" TEXT NOT NULL DEFAULT '',
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    CONSTRAINT "PaymentWebhookEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PaymentWebhookEvent_gateway_externalEventId_key" ON "PaymentWebhookEvent"("gateway", "externalEventId");
CREATE INDEX IF NOT EXISTS "PaymentWebhookEvent_status_receivedAt_idx" ON "PaymentWebhookEvent"("status", "receivedAt");
CREATE INDEX IF NOT EXISTS "PaymentWebhookEvent_paymentId_idx" ON "PaymentWebhookEvent"("paymentId");

CREATE TABLE IF NOT EXISTS "CampaignShare" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "channel" "ShareChannel" NOT NULL DEFAULT 'LINK',
    "sharedById" TEXT,
    "url" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CampaignShare_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CampaignShare_campaignId_createdAt_idx" ON "CampaignShare"("campaignId", "createdAt");
CREATE INDEX IF NOT EXISTS "CampaignShare_channel_createdAt_idx" ON "CampaignShare"("channel", "createdAt");

ALTER TABLE "Refund" DROP CONSTRAINT IF EXISTS "Refund_paymentId_fkey";
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Refund" DROP CONSTRAINT IF EXISTS "Refund_donationId_fkey";
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Refund" DROP CONSTRAINT IF EXISTS "Refund_requestedById_fkey";
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Refund" DROP CONSTRAINT IF EXISTS "Refund_processedById_fkey";
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_processedById_fkey" FOREIGN KEY ("processedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PaymentLog" DROP CONSTRAINT IF EXISTS "PaymentLog_paymentId_fkey";
ALTER TABLE "PaymentLog" ADD CONSTRAINT "PaymentLog_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PaymentLog" DROP CONSTRAINT IF EXISTS "PaymentLog_donationId_fkey";
ALTER TABLE "PaymentLog" ADD CONSTRAINT "PaymentLog_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PaymentWebhookEvent" DROP CONSTRAINT IF EXISTS "PaymentWebhookEvent_paymentId_fkey";
ALTER TABLE "PaymentWebhookEvent" ADD CONSTRAINT "PaymentWebhookEvent_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "CampaignShare" DROP CONSTRAINT IF EXISTS "CampaignShare_campaignId_fkey";
ALTER TABLE "CampaignShare" ADD CONSTRAINT "CampaignShare_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CampaignShare" DROP CONSTRAINT IF EXISTS "CampaignShare_sharedById_fkey";
ALTER TABLE "CampaignShare" ADD CONSTRAINT "CampaignShare_sharedById_fkey" FOREIGN KEY ("sharedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
