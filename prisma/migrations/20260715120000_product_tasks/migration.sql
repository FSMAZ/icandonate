-- AlterTable User
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerifiedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerifyToken" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerifyExpires" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailFrequency" TEXT NOT NULL DEFAULT 'weekly';
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "contactPriority" TEXT NOT NULL DEFAULT 'message_only';

-- AlterTable Listing
ALTER TABLE "Listing" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SchoolRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "schoolName" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "mapLocation" TEXT NOT NULL DEFAULT '',
    "board" TEXT NOT NULL,
    "classesOffered" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SchoolRequest_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'SchoolRequest_userId_fkey'
  ) THEN
    ALTER TABLE "SchoolRequest"
      ADD CONSTRAINT "SchoolRequest_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- Backfill expiry for existing active listings (30 days from createdAt)
UPDATE "Listing"
SET "expiresAt" = "createdAt" + INTERVAL '30 days'
WHERE "expiresAt" IS NULL;

-- Existing accounts stay usable (new signups must verify email)
UPDATE "User"
SET "emailVerifiedAt" = COALESCE("emailVerifiedAt", "createdAt")
WHERE "deletedAt" IS NULL;
