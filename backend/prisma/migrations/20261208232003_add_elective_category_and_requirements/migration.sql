-- AlterEnum
ALTER TYPE "CourseCategory" ADD VALUE 'ELECTIVE';

-- AlterTable
ALTER TABLE "CurriculumCourse" ADD COLUMN     "isElectiveSlot" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isTrackElective" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "track" TEXT,
ALTER COLUMN "yearLevel" DROP NOT NULL,
ALTER COLUMN "semester" DROP NOT NULL;

-- CreateTable
CREATE TABLE "CurriculumElectiveRequirement" (
    "id" SERIAL NOT NULL,
    "curriculumId" INTEGER NOT NULL,
    "slotCourseId" INTEGER,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "yearLevel" INTEGER NOT NULL,
    "semester" "Semester" NOT NULL,
    "track" TEXT,
    "units" INTEGER NOT NULL DEFAULT 3,
    "lectureHours" INTEGER NOT NULL DEFAULT 0,
    "laboratoryHours" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CurriculumElectiveRequirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CurriculumElectiveOption" (
    "id" SERIAL NOT NULL,
    "requirementId" INTEGER NOT NULL,
    "courseId" INTEGER NOT NULL,
    "track" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CurriculumElectiveOption_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CurriculumElectiveRequirement_curriculumId_code_key" ON "CurriculumElectiveRequirement"("curriculumId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "CurriculumElectiveOption_requirementId_courseId_key" ON "CurriculumElectiveOption"("requirementId", "courseId");

-- AddForeignKey
ALTER TABLE "CurriculumElectiveRequirement" ADD CONSTRAINT "CurriculumElectiveRequirement_curriculumId_fkey" FOREIGN KEY ("curriculumId") REFERENCES "Curriculum"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CurriculumElectiveRequirement" ADD CONSTRAINT "CurriculumElectiveRequirement_slotCourseId_fkey" FOREIGN KEY ("slotCourseId") REFERENCES "Course"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CurriculumElectiveOption" ADD CONSTRAINT "CurriculumElectiveOption_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "CurriculumElectiveRequirement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CurriculumElectiveOption" ADD CONSTRAINT "CurriculumElectiveOption_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
