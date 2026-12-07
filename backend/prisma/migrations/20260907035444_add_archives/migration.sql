-- CreateEnum
CREATE TYPE "ArchiveCategory" AS ENUM ('REPORT', 'MASTER_SCHEDULE', 'AUDIT_LOG');

-- CreateEnum
CREATE TYPE "ArchiveStatus" AS ENUM ('ARCHIVED', 'RESTORED');

-- CreateTable
CREATE TABLE "Archive" (
    "id" SERIAL NOT NULL,
    "referenceId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "category" "ArchiveCategory" NOT NULL,
    "academicYear" TEXT NOT NULL,
    "semester" "Semester" NOT NULL,
    "fileSize" INTEGER,
    "filePath" TEXT,
    "status" "ArchiveStatus" NOT NULL DEFAULT 'ARCHIVED',
    "archivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "restoredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Archive_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Archive_referenceId_key" ON "Archive"("referenceId");

-- CreateIndex
CREATE INDEX "Archive_category_idx" ON "Archive"("category");

-- CreateIndex
CREATE INDEX "Archive_academicYear_idx" ON "Archive"("academicYear");

-- CreateIndex
CREATE INDEX "Archive_semester_idx" ON "Archive"("semester");

-- CreateIndex
CREATE INDEX "Archive_status_idx" ON "Archive"("status");
