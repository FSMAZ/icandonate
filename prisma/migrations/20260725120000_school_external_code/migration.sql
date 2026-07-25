-- AlterTable
ALTER TABLE "School" ADD COLUMN "externalCode" TEXT;
ALTER TABLE "School" ADD COLUMN "address" TEXT NOT NULL DEFAULT '';

-- CreateIndex
CREATE UNIQUE INDEX "School_externalCode_key" ON "School"("externalCode");

-- CreateIndex
CREATE INDEX "School_name_idx" ON "School"("name");
