/*
  Warnings:

  - Made the column `department` on table `Program` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Program" ALTER COLUMN "department" SET NOT NULL;
