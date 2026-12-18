-- الاسم الجديد: آثاريا. تُحدَّث نصوص الأوسمة الأصلية فقط، وما عدّله المشرف يبقى كما هو
UPDATE "Badge" SET "title" = 'الجواز الكامل' WHERE "id" = 'all' AND "title" = 'السجل الكامل';
UPDATE "Badge" SET "how" = replace("how", 'في السجل', 'في آثاريا') WHERE "how" LIKE '%في السجل%';
