import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      "server-only": path("./tests/empty.ts"),
    },
  },
  test: {
    environment: "node",
    globalSetup: "./tests/global-setup.ts",
    // قاعدة منفصلة حتى لا تمس الاختبارات بيانات التطوير
    env: {
      DATABASE_URL: "file:./test.db",
      SESSION_SECRET: "test-only-secret-0123456789-abcdefghij",
      DEMO_CHECKIN: "false",
      UPLOAD_DIR: "test-uploads",
    },
  },
});
