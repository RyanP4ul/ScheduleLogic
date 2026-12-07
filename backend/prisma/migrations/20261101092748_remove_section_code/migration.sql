/*
  Warnings:

  - You are about to drop the column `code` on the `Section` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[name,academicPeriodId]` on the table `Section` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Section_code_academicPeriodId_key";

-- AlterTable
ALTER TABLE "Section" DROP COLUMN "code";

-- CreateIndex
CREATE UNIQUE INDEX "Section_name_academicPeriodId_key" ON "Section"("name", "academicPeriodId");
