import { prisma } from "@/lib/prisma";

// العداد في قاعدة البيانات: على Vercel تعمل عدة نسخ من الخادم ولا تتشارك الذاكرة
export async function isRateLimited(key: string, max = 5, windowMs = 15 * 60_000): Promise<boolean> {
  const now = Date.now();
  const until = now + windowMs;
  // أمر واحد حتى لا يضيع العد بين طلبين متزامنين
  const [row] = await prisma.$queryRaw<{ count: number | bigint }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${until})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "resetAt" <= ${now} THEN 1 ELSE "count" + 1 END,
      "resetAt" = CASE WHEN "resetAt" <= ${now} THEN ${until} ELSE "resetAt" END
    RETURNING "count"`;
  // تنظيف العدادات المنتهية من حين لآخر
  if (Math.random() < 0.02) await prisma.rateLimit.deleteMany({ where: { resetAt: { lte: now } } });
  return Number(row.count) > max;
}

// عنوان الزائر. Vercel يكتب هذا الترويسة بنفسه فلا يمكن للزائر تزويرها
export const clientIp = (headers: Headers) => headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

// المحاولة الناجحة لا تُحسب، دون تصفير ما سبقها من محاولات فاشلة
export const forgive = (key: string) =>
  prisma.rateLimit.updateMany({ where: { key }, data: { count: { decrement: 1 } } });

export const clearAttempts = (key: string) => prisma.rateLimit.deleteMany({ where: { key } });
