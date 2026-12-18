import type { Metadata, Viewport } from "next";
import { Amiri, IBM_Plex_Sans_Arabic } from "next/font/google";
import { MotionProvider } from "@/components/motion-provider";
import { Scene3D } from "@/components/scene-3d";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { VerifyNotice } from "@/components/verify-notice";
import { BackToTop, Breadcrumbs } from "@/components/wayfinding";
import "./globals.css";

// أميري: مستوحى من حروف مطبعة بولاق المصرية. بلكس: للنص المقروء.
const amiri = Amiri({ variable: "--font-amiri", subsets: ["arabic", "latin"], weight: ["400", "700"] });
const plex = IBM_Plex_Sans_Arabic({
  variable: "--font-plex",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: { default: "آثاريا", template: "%s | آثاريا" },
  description: "سجل رقمي حي لتراث مصر وحرفها التقليدية، من الدلتا إلى النوبة.",
};

export const viewport: Viewport = { themeColor: "#0f4c5c" };

// الهيكل العام: عربي من اليمين لليسار
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${amiri.variable} ${plex.variable}`}>
      <body className="flex min-h-dvh flex-col pb-16 antialiased sm:pb-0">
        <a
          href="#main"
          className="btn btn-gold sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[2000]"
        >
          تخطَّ إلى المحتوى
        </a>
        <MotionProvider>
          <Scene3D />
          <SiteHeader />
          <VerifyNotice />
          <main id="main" className="flex-1">
            <Breadcrumbs />
            {children}
          </main>
          <SiteFooter />
          <BackToTop />
        </MotionProvider>
      </body>
    </html>
  );
}
