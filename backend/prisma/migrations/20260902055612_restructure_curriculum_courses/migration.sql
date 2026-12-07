/*
  Warnings:

  - You are about to drop the column `curriculumId` on the `Course` table. All the data in the column will be lost.
  - The `category` column on the `Course` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `status` column on the `Course` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - A unique constraint covering the columns `[code]` on the table `Course` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "CourseCategory" AS ENUM ('MAJOR', 'GE', 'OTHER');

-- CreateEnum
CREATE TYPE "CourseStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- DropForeignKey
ALTER TABLE "Course" DROP CONSTRAINT "Course_curriculumId_fkey";

-- DropIndex
DROP INDEX "Course_code_curriculumId_key";

-- AlterTable
ALTER TABLE "Course" DROP COLUMN "curriculumId",
DROP COLUMN "category",
ADD COLUMN     "category" "CourseCategory" NOT NULL DEFAULT 'MAJOR',
DROP COLUMN "status",
ADD COLUMN     "status" "CourseStatus" NOT NULL DEFAULT 'ACTIVE';

-- DropEnum
DROP TYPE "SubjectCategory";

-- DropEnum
DROP TYPE "SubjectStatus";

-- CreateTable
CREATE TABLE "CurriculumCourse" (
    "id" SERIAL NOT NULL,
    "curriculumId" INTEGER NOT NULL,
    "courseId" INTEGER NOT NULL,
    "yearLevel" INTEGER NOT NULL,
    "semester" "Semester" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CurriculumCourse_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CurriculumCourse_curriculumId_courseId_key" ON "CurriculumCourse"("curriculumId", "courseId");

-- CreateIndex
CREATE UNIQUE INDEX "Course_code_key" ON "Course"("code");

-- AddForeignKey
ALTER TABLE "CurriculumCourse" ADD CONSTRAINT "CurriculumCourse_curriculumId_fkey" FOREIGN KEY ("curriculumId") REFERENCES "Curriculum"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CurriculumCourse" ADD CONSTRAINT "CurriculumCourse_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
