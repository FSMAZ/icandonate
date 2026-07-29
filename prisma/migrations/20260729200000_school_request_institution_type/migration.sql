-- AlterTable
ALTER TABLE "SchoolRequest" ADD COLUMN IF NOT EXISTS "institutionType" TEXT NOT NULL DEFAULT 'school';

-- Backfill / soften board requirement for older rows
ALTER TABLE "SchoolRequest" ALTER COLUMN "board" SET DEFAULT '';
UPDATE "SchoolRequest" SET "board" = '' WHERE "board" IS NULL;
