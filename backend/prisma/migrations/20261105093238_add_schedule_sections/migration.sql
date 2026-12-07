-- CreateTable
CREATE TABLE "ScheduleSection" (
    "scheduleId" INTEGER NOT NULL,
    "sectionId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScheduleSection_pkey" PRIMARY KEY ("scheduleId","sectionId")
);

-- CreateIndex
CREATE INDEX "ScheduleSection_sectionId_idx" ON "ScheduleSection"("sectionId");

-- AddForeignKey
ALTER TABLE "ScheduleSection" ADD CONSTRAINT "ScheduleSection_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "Schedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleSection" ADD CONSTRAINT "ScheduleSection_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Preserve existing schedule-section relationships
INSERT INTO "ScheduleSection" ("scheduleId", "sectionId")
SELECT "id", "sectionId"
FROM "Schedule";