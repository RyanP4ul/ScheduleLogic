/*
  Warnings:

  - A unique constraint covering the columns `[code]` on the table `Room` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `buildingId` to the `Room` table without a default value. This is not possible if the table is not empty.
  - Added the required column `classification` to the `Room` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `Room` table without a default value. This is not possible if the table is not empty.
  - Added the required column `floor` to the `Room` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "RoomClassification" AS ENUM ('LECTURE_ROOM', 'COMPUTER_LAB', 'SCIENCE_LAB', 'EVENT_ROOM', 'KITCHEN_FACILITY', 'OTHER');

-- CreateEnum
CREATE TYPE "RoomStatus" AS ENUM ('READY', 'IN_USE', 'MAINTENANCE', 'RESERVED');

-- DropIndex
DROP INDEX "Room_name_key";

-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "buildingId" INTEGER NOT NULL,
ADD COLUMN     "classification" "RoomClassification" NOT NULL,
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "floor" INTEGER NOT NULL,
ADD COLUMN     "status" "RoomStatus" NOT NULL DEFAULT 'READY';

-- CreateTable
CREATE TABLE "Building" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "otherName" TEXT,
    "code" TEXT NOT NULL,
    "acronym" TEXT NOT NULL,
    "floors" INTEGER NOT NULL,
    "lanReady" BOOLEAN NOT NULL DEFAULT false,
    "hasTelevision" BOOLEAN NOT NULL DEFAULT false,
    "hasWhiteboard" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Building_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Building_code_key" ON "Building"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Building_acronym_key" ON "Building"("acronym");

-- CreateIndex
CREATE UNIQUE INDEX "Room_code_key" ON "Room"("code");

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "Building"("id") ON DELETE CASCADE ON UPDATE CASCADE;
