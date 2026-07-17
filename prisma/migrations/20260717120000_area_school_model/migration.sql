-- Area / School relational model + admin flag + optional listing.schoolId

CREATE TYPE "SchoolStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE IF NOT EXISTS "Area" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "town" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Area_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Area_name_district_town_key" ON "Area"("name", "district", "town");
CREATE INDEX IF NOT EXISTS "Area_isActive_name_idx" ON "Area"("isActive", "name");

CREATE TABLE IF NOT EXISTS "School" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "board" TEXT,
    "areaId" TEXT NOT NULL,
    "status" "SchoolStatus" NOT NULL DEFAULT 'PENDING',
    "submittedById" TEXT,
    "reviewedById" TEXT,
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "School_areaId_status_idx" ON "School"("areaId", "status");
CREATE INDEX IF NOT EXISTS "School_status_createdAt_idx" ON "School"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "School_submittedById_createdAt_idx" ON "School"("submittedById", "createdAt");

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "isAdmin" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "primaryAreaId" TEXT;

CREATE INDEX IF NOT EXISTS "User_primaryAreaId_idx" ON "User"("primaryAreaId");

ALTER TABLE "Listing" ADD COLUMN IF NOT EXISTS "schoolId" TEXT;
CREATE INDEX IF NOT EXISTS "Listing_schoolId_idx" ON "Listing"("schoolId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'School_areaId_fkey'
  ) THEN
    ALTER TABLE "School"
      ADD CONSTRAINT "School_areaId_fkey"
      FOREIGN KEY ("areaId") REFERENCES "Area"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'School_submittedById_fkey'
  ) THEN
    ALTER TABLE "School"
      ADD CONSTRAINT "School_submittedById_fkey"
      FOREIGN KEY ("submittedById") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'School_reviewedById_fkey'
  ) THEN
    ALTER TABLE "School"
      ADD CONSTRAINT "School_reviewedById_fkey"
      FOREIGN KEY ("reviewedById") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'User_primaryAreaId_fkey'
  ) THEN
    ALTER TABLE "User"
      ADD CONSTRAINT "User_primaryAreaId_fkey"
      FOREIGN KEY ("primaryAreaId") REFERENCES "Area"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Listing_schoolId_fkey'
  ) THEN
    ALTER TABLE "Listing"
      ADD CONSTRAINT "Listing_schoolId_fkey"
      FOREIGN KEY ("schoolId") REFERENCES "School"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
