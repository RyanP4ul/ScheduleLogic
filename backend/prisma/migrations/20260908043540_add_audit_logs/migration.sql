-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('LOGIN', 'CREATE', 'UPDATE', 'DELETE', 'ARCHIVE', 'RESTORE');

-- CreateEnum
CREATE TYPE "AuditModule" AS ENUM ('SYSTEM', 'USER_MANAGEMENT', 'FACULTY_HUB', 'CURRICULUM', 'PROGRAMS', 'SUBJECTS', 'ROOM_MANAGEMENT', 'SCHEDULE', 'MASTER_SCHEDULE', 'REPORTS', 'ARCHIVES', 'SETTINGS');

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER,
    "action" "AuditAction" NOT NULL,
    "module" "AuditModule" NOT NULL,
    "description" TEXT NOT NULL,
    "academicYear" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");

-- CreateIndex
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");

-- CreateIndex
CREATE INDEX "AuditLog_module_idx" ON "AuditLog"("module");

-- CreateIndex
CREATE INDEX "AuditLog_academicYear_idx" ON "AuditLog"("academicYear");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
