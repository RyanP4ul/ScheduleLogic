-- CreateEnum
CREATE TYPE "AcademicPeriodStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateTable
CREATE TABLE "AcademicPeriod" (
    "id" SERIAL NOT NULL,
    "schoolYear" TEXT NOT NULL,
    "semester" "Semester" NOT NULL,
    "remarks" TEXT,
    "status" "AcademicPeriodStatus" NOT NULL DEFAULT 'ACTIVE',
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AcademicPeriod_schoolYear_semester_key" ON "AcademicPeriod"("schoolYear", "semester");
