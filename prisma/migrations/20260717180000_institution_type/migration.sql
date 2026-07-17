-- CreateEnum
CREATE TYPE "InstitutionType" AS ENUM ('SCHOOL', 'COLLEGE', 'UNIVERSITY', 'INSTITUTE');

-- AlterTable
ALTER TABLE "School" ADD COLUMN "type" "InstitutionType" NOT NULL DEFAULT 'SCHOOL';

-- AlterTable
ALTER TABLE "Listing" ALTER COLUMN "city" SET DEFAULT 'Karachi';

-- CreateIndex
CREATE INDEX "School_type_status_idx" ON "School"("type", "status");
