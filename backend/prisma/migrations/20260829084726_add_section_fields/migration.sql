/*
  Warnings:

  - A unique constraint covering the columns `[code]` on the table `Section` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `Section` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "SectionStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- AlterTable
ALTER TABLE "Section" ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "status" "SectionStatus" NOT NULL DEFAULT 'ACTIVE';

-- CreateIndex
CREATE UNIQUE INDEX "Section_code_key" ON "Section"("code");
