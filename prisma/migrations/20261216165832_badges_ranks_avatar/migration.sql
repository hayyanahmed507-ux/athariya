-- AlterTable
ALTER TABLE "User" ADD COLUMN "avatarUrl" TEXT;

-- CreateTable
CREATE TABLE "Badge" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "how" TEXT NOT NULL,
    "motif" TEXT NOT NULL,
    "rule" TEXT NOT NULL,
    "target" TEXT,
    "count" INTEGER NOT NULL DEFAULT 1,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "Rank" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "minStamps" INTEGER NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Rank_name_key" ON "Rank"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Rank_minStamps_key" ON "Rank"("minStamps");

-- الأوسمة والألقاب الأساسية (بنفس المعرّفات السابقة حتى تبقى الأوسمة الممنوحة)
INSERT INTO "Badge" ("id","title","how","motif","rule","target","count","sortOrder") VALUES
('first','أول خطوة','زُر أي مكان في السجل واحصل على ختمك الأول.','step','STAMPS',NULL,1,1),
('traveller','رحّالة','اجمع 4 أختام من أي أماكن.','compass','STAMPS',NULL,4,2),
('guardian','حارس التراث','اجمع 8 أختام من أي أماكن.','shield','STAMPS',NULL,8,3),
('governorates','ابن النيل','اختم جوازك في 5 محافظات مختلفة.','pin','GOVERNORATES',NULL,5,4),
('endangered','نصير الحرف','زُر 3 من الأماكن أو الحرف المهددة بالاندثار.','TRADITIONAL_CRAFT','ENDANGERED',NULL,3,5),
('region-DELTA','وسام الدلتا والقناة','اختم كل أماكن إقليم الدلتا والقناة.','region','REGION','DELTA',1,6),
('region-GREATER_CAIRO','وسام القاهرة الكبرى','اختم كل أماكن إقليم القاهرة الكبرى.','region','REGION','GREATER_CAIRO',1,7),
('region-UPPER_EGYPT','وسام الصعيد والبحر الأحمر','اختم كل أماكن إقليم الصعيد والبحر الأحمر.','region','REGION','UPPER_EGYPT',1,8),
('region-SINAI','وسام سيناء','اختم كل أماكن إقليم سيناء.','region','REGION','SINAI',1,9),
('region-WESTERN_DESERT','وسام الصحراء الغربية','اختم كل أماكن إقليم الصحراء الغربية.','region','REGION','WESTERN_DESERT',1,10);

INSERT INTO "Badge" ("id","title","how","motif","rule","target","count","sortOrder")
SELECT 'era-' || "code", 'خبير ' || "name", 'اختم كل الأماكن المصنفة "' || "name" || '".', "art", 'ERA', "code", 1, 10 + "sortOrder" FROM "Era";

INSERT INTO "Badge" ("id","title","how","motif","rule","target","count","sortOrder") VALUES
('all','السجل الكامل','اختم كل الأماكن المنشورة في السجل.','book','ALL',NULL,1,999);

INSERT INTO "Rank" ("id","name","minStamps") VALUES
('rank-0','مسافر جديد',0),('rank-1','مستكشف',1),('rank-4','رحّالة',4),('rank-8','حارس التراث',8);
