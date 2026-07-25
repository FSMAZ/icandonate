-- CreateTable
CREATE TABLE "VolunteerInterest" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "areaId" TEXT,
    "areaName" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "hoursPerWeek" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'new',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VolunteerInterest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VolunteerInterest_status_createdAt_idx" ON "VolunteerInterest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "VolunteerInterest_email_createdAt_idx" ON "VolunteerInterest"("email", "createdAt");

-- CreateIndex
CREATE INDEX "VolunteerInterest_userId_idx" ON "VolunteerInterest"("userId");

-- CreateIndex
CREATE INDEX "VolunteerInterest_areaId_idx" ON "VolunteerInterest"("areaId");

-- AddForeignKey
ALTER TABLE "VolunteerInterest" ADD CONSTRAINT "VolunteerInterest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VolunteerInterest" ADD CONSTRAINT "VolunteerInterest_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area"("id") ON DELETE SET NULL ON UPDATE CASCADE;
