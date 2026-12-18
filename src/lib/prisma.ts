import { PrismaClient } from "@/generated/prisma/client";
import { databaseAdapter } from "./db-adapter";

// نسخة واحدة من العميل حتى لا تتكرر الاتصالات أثناء إعادة التحميل في التطوير
function createClient() {
  // حذف حقل كلمة المرور من كل النتائج افتراضيًا
  return new PrismaClient({ adapter: databaseAdapter(), omit: { user: { password: true } } });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createClient>;
};

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
