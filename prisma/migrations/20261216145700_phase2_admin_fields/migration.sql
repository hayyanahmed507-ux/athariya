-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Landmark" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "governorate" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "era" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "historicalStory" TEXT NOT NULL,
    "latitude" REAL NOT NULL,
    "longitude" REAL NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "imageCredit" TEXT,
    "isEndangered" BOOLEAN NOT NULL DEFAULT false,
    "supportTip" TEXT,
    "archivedAt" DATETIME,
    "audioText" TEXT NOT NULL,
    "checkInRadiusM" INTEGER NOT NULL DEFAULT 1000,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "submittedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Landmark_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Landmark" ("audioText", "checkInRadiusM", "createdAt", "description", "era", "governorate", "historicalStory", "id", "imageUrl", "latitude", "longitude", "region", "status", "submittedById", "title") SELECT "audioText", "checkInRadiusM", "createdAt", "description", "era", "governorate", "historicalStory", "id", "imageUrl", "latitude", "longitude", "region", "status", "submittedById", "title" FROM "Landmark";
DROP TABLE "Landmark";
ALTER TABLE "new_Landmark" RENAME TO "Landmark";
CREATE INDEX "Landmark_status_createdAt_idx" ON "Landmark"("status", "createdAt");
CREATE INDEX "Landmark_status_region_idx" ON "Landmark"("status", "region");
CREATE INDEX "Landmark_status_governorate_idx" ON "Landmark"("status", "governorate");
CREATE INDEX "Landmark_status_era_idx" ON "Landmark"("status", "era");
CREATE INDEX "Landmark_submittedById_idx" ON "Landmark"("submittedById");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
