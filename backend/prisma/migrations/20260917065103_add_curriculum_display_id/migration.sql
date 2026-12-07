/*
  Warnings:

  - A unique constraint covering the columns `[displayId]` on the table `Curriculum` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Curriculum" ADD COLUMN     "displayId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Curriculum_displayId_key" ON "Curriculum"("displayId");
