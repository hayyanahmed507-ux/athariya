-- أوسمة العصور الجديدة
INSERT OR IGNORE INTO "Badge" ("id", "title", "how", "motif", "rule", "target", "count", "active", "sortOrder") VALUES
('era-MODERN', 'خبير العصر الحديث', 'اختم كل الأماكن المصنفة "العصر الحديث".', 'MODERN', 'ERA', 'MODERN', 1, true, 16),
('era-NATURE', 'خبير الطبيعة', 'اختم كل الأماكن المصنفة "طبيعة ومحميات".', 'NATURE', 'ERA', 'NATURE', 1, true, 17),
('era-JEWISH', 'خبير التراث اليهودي', 'اختم كل الأماكن المصنفة "تراث يهودي".', 'JEWISH', 'ERA', 'JEWISH', 1, true, 18);

-- وسام لكل محافظة: ثلاثة أماكن تكفي حتى يبقى في المتناول
INSERT OR IGNORE INTO "Badge" ("id", "title", "how", "motif", "rule", "target", "count", "active", "sortOrder")
SELECT 'gov-' || "code", 'وسام ' || "name", 'اختم 3 أماكن في محافظة ' || "name" || '.', 'pin', 'GOVERNORATE', "code", 3, true,
       100 + ROW_NUMBER() OVER (ORDER BY "region", "name")
FROM "Governorate";
