-- GitHub sign-in creates accounts with no password.
ALTER TABLE "User" ALTER COLUMN "password" DROP NOT NULL;

-- Per-platform sync status and aggregated details.
ALTER TABLE "ConnectedPlatform"
  ADD COLUMN "lastSyncedAt" TIMESTAMP(3),
  ADD COLUMN "lastSyncError" TEXT,
  ADD COLUMN "details" JSONB;
