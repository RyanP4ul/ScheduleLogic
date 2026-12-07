/*
  Warnings:

  - The `acronym` column on `Building` will be removed.
  - The `lanReady` column will be moved from `Room` to `Building`.
*/

-- Drop acronym unique index
DROP INDEX "Building_acronym_key";

-- Remove acronym and add LAN readiness to Building
ALTER TABLE "Building"
DROP COLUMN "acronym",
ADD COLUMN "lanReady" BOOLEAN NOT NULL DEFAULT false;

-- Preserve existing LAN readiness data
-- A building becomes LAN-ready if at least one of its rooms was LAN-ready.
UPDATE "Building" AS b
SET "lanReady" = EXISTS (
    SELECT 1
    FROM "Room" AS r
    WHERE r."buildingId" = b."id"
    AND r."lanReady" = true
);

-- Remove LAN readiness from Room
ALTER TABLE "Room"
DROP COLUMN "lanReady";