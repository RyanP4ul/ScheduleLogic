-- CreateEnum
CREATE TYPE "ScheduleComponent" AS ENUM ('LECTURE', 'LABORATORY');

-- AlterTable
ALTER TABLE "Schedule" ADD COLUMN     "component" "ScheduleComponent" NOT NULL DEFAULT 'LECTURE';
