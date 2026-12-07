/*
  Warnings:

  - Made the column `displayId` on table `Curriculum` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Curriculum" ALTER COLUMN "displayId" SET NOT NULL;
