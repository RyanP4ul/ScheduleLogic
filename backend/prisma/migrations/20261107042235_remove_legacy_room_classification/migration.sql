/*
  Warnings:

  - The values [KITCHEN_FACILITY,OTHER] on the enum `RoomClassification` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "RoomClassification_new" AS ENUM ('LECTURE_ROOM', 'COMPUTER_LAB', 'PHYSICS_ROOM', 'KITCHEN');
ALTER TABLE "Room" ALTER COLUMN "classification" TYPE "RoomClassification_new" USING ("classification"::text::"RoomClassification_new");
ALTER TYPE "RoomClassification" RENAME TO "RoomClassification_old";
ALTER TYPE "RoomClassification_new" RENAME TO "RoomClassification";
DROP TYPE "public"."RoomClassification_old";
COMMIT;
