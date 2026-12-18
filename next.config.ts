import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // شارة أدوات التطوير كانت تغطي زر الدخول والخروج
  devIndicators: false,
  experimental: {
    // صورة حتى 4 ميجابايت مع بقية حقول النموذج، دون حد Vercel
    serverActions: { bodySizeLimit: "4.4mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
