import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import type { Role } from "../src/generated/prisma/enums";
import { hashPassword } from "../src/lib/password";
import { REGION_BY_GOVERNORATE } from "../src/lib/regions";
import { landmarks } from "./data/landmarks";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" }),
});

// كلمات المرور تأتي من البيئة ولا تُكتب في الشيفرة
function requirePassword(name: string) {
  const value = process.env[name];
  if (!value || value.length < 8) {
    throw new Error(`${name} is missing or shorter than 8 characters (run: npm run setup)`);
  }
  return value;
}

// ينشئ الحساب أو يحدّثه، فيمكن تشغيل السكربت أكثر من مرة بأمان
async function upsertUser(email: string, name: string, role: Role, plain: string) {
  const password = await hashPassword(plain);
  await prisma.user.upsert({
    where: { email },
    update: { name, role, password },
    create: { email, name, role, password },
  });
}

async function main() {
  await upsertUser("admin@hekayet.eg", "مشرف سجل النيل", "ADMIN", requirePassword("SEED_ADMIN_PASSWORD"));
  await upsertUser("user@hekayet.eg", "زائر تجريبي", "USER", requirePassword("SEED_USER_PASSWORD"));

  for (const { id, ...landmark } of landmarks) {
    const data = {
      ...landmark,
      region: REGION_BY_GOVERNORATE[landmark.governorate],
      // صور مؤقتة حسب العصر، تُستبدل بصور مرخصة لاحقًا
      imageUrl: `/images/landmarks/${landmark.era.toLowerCase()}.svg`,
      status: "APPROVED" as const,
    };
    await prisma.landmark.upsert({ where: { id }, update: data, create: { id, ...data } });
  }

  console.log(`Seeded 2 accounts and ${landmarks.length} landmarks`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
