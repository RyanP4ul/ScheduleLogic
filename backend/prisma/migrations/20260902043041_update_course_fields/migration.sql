/*
  Warnings:

  - You are about to drop the column `semester` on the `Subject` table. All the data in the column will be lost.
  - You are about to drop the column `yearLevel` on the `Subject` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Subject" DROP COLUMN "semester",
DROP COLUMN "yearLevel";
