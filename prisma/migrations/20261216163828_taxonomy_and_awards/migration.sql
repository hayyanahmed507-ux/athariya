-- CreateTable
CREATE TABLE "Governorate" (
    "code" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "latitude" REAL NOT NULL,
    "longitude" REAL NOT NULL
);

-- CreateTable
CREATE TABLE "Era" (
    "code" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "period" TEXT NOT NULL DEFAULT '',
    "blurb" TEXT NOT NULL DEFAULT '',
    "art" TEXT NOT NULL DEFAULT 'PHARAONIC',
    "sortOrder" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "Award" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "badgeId" TEXT NOT NULL,
    "earnedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "seenAt" DATETIME,
    CONSTRAINT "Award_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- البيانات المرجعية الأساسية، قبل ربط المعالم بها
INSERT INTO "Governorate" ("code", "name", "region", "latitude", "longitude") VALUES
('CAIRO', 'القاهرة', 'GREATER_CAIRO', 30.044, 31.236),
('GIZA', 'الجيزة', 'GREATER_CAIRO', 29.77, 31.1),
('QALYUBIA', 'القليوبية', 'GREATER_CAIRO', 30.33, 31.22),
('ALEXANDRIA', 'الإسكندرية', 'DELTA', 31.2, 29.92),
('BEHEIRA', 'البحيرة', 'DELTA', 30.85, 30.34),
('KAFR_EL_SHEIKH', 'كفر الشيخ', 'DELTA', 31.31, 30.94),
('GHARBIA', 'الغربية', 'DELTA', 30.87, 31.03),
('MONUFIA', 'المنوفية', 'DELTA', 30.51, 30.99),
('DAKAHLIA', 'الدقهلية', 'DELTA', 31.04, 31.38),
('DAMIETTA', 'دمياط', 'DELTA', 31.42, 31.81),
('SHARQIA', 'الشرقية', 'DELTA', 30.73, 31.72),
('PORT_SAID', 'بورسعيد', 'DELTA', 31.26, 32.3),
('ISMAILIA', 'الإسماعيلية', 'DELTA', 30.6, 32.27),
('SUEZ', 'السويس', 'DELTA', 29.97, 32.53),
('FAYOUM', 'الفيوم', 'UPPER_EGYPT', 29.31, 30.84),
('BENI_SUEF', 'بني سويف', 'UPPER_EGYPT', 29.07, 31.1),
('MINYA', 'المنيا', 'UPPER_EGYPT', 28.1, 30.75),
('ASYUT', 'أسيوط', 'UPPER_EGYPT', 27.18, 31.18),
('SOHAG', 'سوهاج', 'UPPER_EGYPT', 26.56, 31.69),
('QENA', 'قنا', 'UPPER_EGYPT', 26.16, 32.72),
('LUXOR', 'الأقصر', 'UPPER_EGYPT', 25.69, 32.64),
('ASWAN', 'أسوان', 'UPPER_EGYPT', 24.09, 32.9),
('RED_SEA', 'البحر الأحمر', 'UPPER_EGYPT', 26.2, 33.8),
('NORTH_SINAI', 'شمال سيناء', 'SINAI', 30.9, 33.8),
('SOUTH_SINAI', 'جنوب سيناء', 'SINAI', 28.6, 33.9),
('MATROUH', 'مطروح', 'WESTERN_DESERT', 30.0, 27.0),
('NEW_VALLEY', 'الوادي الجديد', 'WESTERN_DESERT', 25.45, 29.0);

INSERT INTO "Era" ("code", "name", "period", "blurb", "art", "sortOrder") VALUES
('PHARAONIC', 'فرعوني', '3100 – 332 ق.م', 'حجر يتعلم أن يبلغ السماء: أهرامات ومعابد من عصر الأسرات.', 'PHARAONIC', 1),
('GRECO_ROMAN', 'يوناني روماني', '332 ق.م – 641 م', 'حيث تحدثت آلهة مصر بلسان يوناني وروماني.', 'GRECO_ROMAN', 2),
('COPTIC', 'قبطي ومسيحي', 'منذ القرن الأول الميلادي', 'أديرة وكنائس حفظت الصلاة والمخطوط.', 'COPTIC', 3),
('ISLAMIC', 'إسلامي', 'منذ 641 م', 'مآذن وقلاع وبيوت منقوشة من القاهرة إلى البحر.', 'ISLAMIC', 4),
('TRADITIONAL_CRAFT', 'حرف وتراث شعبي', 'حية حتى اليوم', 'طين وخيط ونخيل في أيدٍ تقاوم النسيان.', 'TRADITIONAL_CRAFT', 5);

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
    CONSTRAINT "Landmark_governorate_fkey" FOREIGN KEY ("governorate") REFERENCES "Governorate" ("code") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Landmark_era_fkey" FOREIGN KEY ("era") REFERENCES "Era" ("code") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Landmark_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Landmark" ("archivedAt", "audioText", "checkInRadiusM", "createdAt", "description", "era", "governorate", "historicalStory", "id", "imageCredit", "imageUrl", "isEndangered", "latitude", "longitude", "region", "status", "submittedById", "supportTip", "title") SELECT "archivedAt", "audioText", "checkInRadiusM", "createdAt", "description", "era", "governorate", "historicalStory", "id", "imageCredit", "imageUrl", "isEndangered", "latitude", "longitude", "region", "status", "submittedById", "supportTip", "title" FROM "Landmark";
DROP TABLE "Landmark";
ALTER TABLE "new_Landmark" RENAME TO "Landmark";
CREATE INDEX "Landmark_status_createdAt_idx" ON "Landmark"("status", "createdAt");
CREATE INDEX "Landmark_status_region_idx" ON "Landmark"("status", "region");
CREATE INDEX "Landmark_status_governorate_idx" ON "Landmark"("status", "governorate");
CREATE INDEX "Landmark_status_era_idx" ON "Landmark"("status", "era");
CREATE INDEX "Landmark_submittedById_idx" ON "Landmark"("submittedById");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Governorate_name_key" ON "Governorate"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Era_name_key" ON "Era"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Award_userId_badgeId_key" ON "Award"("userId", "badgeId");
