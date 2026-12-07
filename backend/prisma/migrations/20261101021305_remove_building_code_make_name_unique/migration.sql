/*
  Warnings:

  - You are about to drop the column `code` on the `Building` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[name]` on the table `Building` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Building_code_key";

-- AlterTable
ALTER TABLE "Building" DROP COLUMN "code";

-- CreateIndex
CREATE UNIQUE INDEX "Building_name_key" ON "Building"("name");
