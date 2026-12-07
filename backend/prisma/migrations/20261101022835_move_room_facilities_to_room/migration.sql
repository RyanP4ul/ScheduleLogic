/*
  Warnings:

  - You are about to drop the column `hasTelevision` on the `Building` table. All the data in the column will be lost.
  - You are about to drop the column `hasWhiteboard` on the `Building` table. All the data in the column will be lost.
  - You are about to drop the column `lanReady` on the `Building` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Building" DROP COLUMN "hasTelevision",
DROP COLUMN "hasWhiteboard",
DROP COLUMN "lanReady";

-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "hasTelevision" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasWhiteboard" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lanReady" BOOLEAN NOT NULL DEFAULT false;
