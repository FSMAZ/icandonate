-- AlterTable
ALTER TABLE "School" ADD COLUMN "ownership" TEXT;

-- CreateIndex
CREATE INDEX "School_type_ownership_status_idx" ON "School"("type", "ownership", "status");
