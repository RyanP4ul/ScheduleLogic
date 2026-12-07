/*
  Warnings:

  - You are about to drop the column `programId` on the `Curriculum` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Curriculum" DROP CONSTRAINT "Curriculum_programId_fkey";

-- AlterTable
ALTER TABLE "Curriculum" DROP COLUMN "programId";

-- CreateTable
CREATE TABLE "_CurriculumToProgram" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_CurriculumToProgram_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_CurriculumToProgram_B_index" ON "_CurriculumToProgram"("B");

-- AddForeignKey
ALTER TABLE "_CurriculumToProgram" ADD CONSTRAINT "_CurriculumToProgram_A_fkey" FOREIGN KEY ("A") REFERENCES "Curriculum"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CurriculumToProgram" ADD CONSTRAINT "_CurriculumToProgram_B_fkey" FOREIGN KEY ("B") REFERENCES "Program"("id") ON DELETE CASCADE ON UPDATE CASCADE;
