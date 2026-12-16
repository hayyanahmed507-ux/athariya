-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'USER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Landmark" (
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
    "audioText" TEXT NOT NULL,
    "checkInRadiusM" INTEGER NOT NULL DEFAULT 1000,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "submittedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Landmark_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Stamp" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "landmarkId" TEXT NOT NULL,
    "verifiedByGps" BOOLEAN NOT NULL DEFAULT true,
    "earnedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Stamp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Stamp_landmarkId_fkey" FOREIGN KEY ("landmarkId") REFERENCES "Landmark" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Landmark_status_createdAt_idx" ON "Landmark"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Landmark_status_region_idx" ON "Landmark"("status", "region");

-- CreateIndex
CREATE INDEX "Landmark_status_governorate_idx" ON "Landmark"("status", "governorate");

-- CreateIndex
CREATE INDEX "Landmark_status_era_idx" ON "Landmark"("status", "era");

-- CreateIndex
CREATE INDEX "Landmark_submittedById_idx" ON "Landmark"("submittedById");

-- CreateIndex
CREATE INDEX "Stamp_landmarkId_idx" ON "Stamp"("landmarkId");

-- CreateIndex
CREATE UNIQUE INDEX "Stamp_userId_landmarkId_key" ON "Stamp"("userId", "landmarkId");
