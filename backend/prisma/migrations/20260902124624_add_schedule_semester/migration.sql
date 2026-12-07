/*
  Warnings:

  - Added the required column `semester` to the `Schedule` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Schedule" ADD COLUMN     "semester" "Semester" NOT NULL;
