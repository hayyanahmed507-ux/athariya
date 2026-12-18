import { execSync } from "node:child_process";
import { rmSync } from "node:fs";

// قاعدة اختبار جديدة قبل كل تشغيل، تُحذف بعده
export default function setup() {
  rmSync("test.db", { force: true });
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "pipe",
  });
  return () => {
    rmSync("test.db", { force: true });
    rmSync("test-uploads", { recursive: true, force: true });
  };
}
