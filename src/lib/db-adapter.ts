import { PrismaLibSql } from "@prisma/adapter-libsql";

// ملف محلي أثناء التطوير، وقاعدة Turso على الخادم (libsql://…)
export const databaseAdapter = () =>
  new PrismaLibSql({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  });
