import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

// نسخة واحدة من العميل حتى لا تتكرر الاتصالات أثناء إعادة التحميل في التطوير
function createClient() {
  const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  });
  // حذف حقل كلمة المرور من كل النتائج افتراضيًا
  return new PrismaClient({ adapter, omit: { user: { password: true } } });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createClient>;
};

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
