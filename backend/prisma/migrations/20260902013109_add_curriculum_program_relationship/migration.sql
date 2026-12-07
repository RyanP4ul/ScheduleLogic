/*
  Warnings:

  - You are about to drop the column `academicYear` on the `Curriculum` table. All the data in the column will be lost.
  - You are about to drop the `_CurriculumToProgram` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `programId` to the `Curriculum` table without a default value. This is not possible if the table is not empty.
  - Added the required column `schoolYear` to the `Curriculum` table without a default value. This is not possible if the table is not empty.
  - Added the required column `versionName` to the `Curriculum` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "_CurriculumToProgram" DROP CONSTRAINT "_CurriculumToProgram_A_fkey";

-- DropForeignKey
ALTER TABLE "_CurriculumToProgram" DROP CONSTRAINT "_CurriculumToProgram_B_fkey";

-- AlterTable
ALTER TABLE "Curriculum" DROP COLUMN "academicYear",
ADD COLUMN     "programId" INTEGER NOT NULL,
ADD COLUMN     "schoolYear" TEXT NOT NULL,
ADD COLUMN     "versionName" TEXT NOT NULL;

-- DropTable
DROP TABLE "_CurriculumToProgram";

-- AddForeignKey
ALTER TABLE "Curriculum" ADD CONSTRAINT "Curriculum_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
