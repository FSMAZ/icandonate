-- AlterTable
ALTER TABLE "TeacherApplication" ADD COLUMN "schoolCity" TEXT NOT NULL DEFAULT '';
ALTER TABLE "TeacherApplication" ADD COLUMN "schoolDistrict" TEXT NOT NULL DEFAULT '';
ALTER TABLE "TeacherApplication" ADD COLUMN "schoolArea" TEXT NOT NULL DEFAULT '';
ALTER TABLE "TeacherApplication" ADD COLUMN "schoolAddress" TEXT NOT NULL DEFAULT '';
ALTER TABLE "TeacherApplication" ADD COLUMN "schoolType" TEXT NOT NULL DEFAULT '';
ALTER TABLE "TeacherApplication" ALTER COLUMN "subjects" SET DEFAULT '';

-- Keep older applications readable in the new school detail fields.
UPDATE "TeacherApplication"
SET
  "schoolAddress" = CASE WHEN "schoolAddress" = '' THEN "schoolLocation" ELSE "schoolAddress" END
WHERE "schoolLocation" <> '';
