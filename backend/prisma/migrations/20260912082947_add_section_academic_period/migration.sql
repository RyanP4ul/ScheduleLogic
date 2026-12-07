/*
  Safe migration:
  - Adds academicPeriodId to existing Section records
  - Backfills it from the Section's Curriculum
  - Makes the column required
  - Changes global section-code uniqueness to per-academic-period uniqueness
  - Adds the AcademicPeriod foreign key
*/

-- Drop the old globally-unique section code index
DROP INDEX "Section_code_key";

-- Add the column as nullable temporarily
ALTER TABLE "Section"
ADD COLUMN "academicPeriodId" INTEGER;

-- Backfill existing sections using their curriculum's academic period
UPDATE "Section" s
SET "academicPeriodId" = c."academicPeriodId"
FROM "Curriculum" c
WHERE s."curriculumId" = c."id";

-- Make sure every existing section received an academic period
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "Section"
    WHERE "academicPeriodId" IS NULL
  ) THEN
    RAISE EXCEPTION
      'Migration failed: one or more sections could not be assigned an academic period.';
  END IF;
END $$;

-- Now that existing rows have values, make the column required
ALTER TABLE "Section"
ALTER COLUMN "academicPeriodId" SET NOT NULL;

-- Section codes only need to be unique within an academic period
CREATE UNIQUE INDEX "Section_code_academicPeriodId_key"
ON "Section"("code", "academicPeriodId");

-- Add the foreign key to AcademicPeriod
ALTER TABLE "Section"
ADD CONSTRAINT "Section_academicPeriodId_fkey"
FOREIGN KEY ("academicPeriodId")
REFERENCES "AcademicPeriod"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;