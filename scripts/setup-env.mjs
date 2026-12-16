// ينشئ ملف .env بأسرار عشوائية عند أول تشغيل، ولا يغيّر ملفًا موجودًا
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.log(".env already exists - left unchanged");
} else {
  const secret = (bytes) => randomBytes(bytes).toString("base64url");
  writeFileSync(
    ".env",
    [
      'DATABASE_URL="file:./dev.db"',
      `SESSION_SECRET="${secret(48)}"`,
      `SEED_ADMIN_PASSWORD="${secret(12)}"`,
      `SEED_USER_PASSWORD="${secret(12)}"`,
      "# true: stamps can be earned from anywhere (for judging demos)",
      'DEMO_CHECKIN="false"',
      "",
    ].join("\n"),
    { flag: "wx" },
  );
  console.log("Created .env with random secrets");
}
