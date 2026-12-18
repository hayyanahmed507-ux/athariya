"use client";

import { ArrowUp } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Horizon } from "./horizon";

const TITLES: Record<string, string> = {
  "/explore": "الخريطة",
  "/passport": "جواز السفر",
  "/contribute": "ساهم",
  "/account": "حسابي",
  "/login": "تسجيل الدخول",
  "/register": "حساب جديد",
  "/admin": "لوحة التحكم",
  "/admin/new": "إضافة معلم",
  "/admin/lists": "المحافظات والعصور",
  "/admin/badges": "الأوسمة والألقاب",
};

// مسار "أين أنا" أعلى كل صفحة داخلية. صفحة المعلم لها مسارها الخاص باسم الإقليم.
export function Breadcrumbs() {
  const pathname = usePathname();
  const title = TITLES[pathname] ?? (/^\/admin\/[^/]+$/.test(pathname) ? "تعديل معلم" : undefined);
  if (!title) return null;
  const parent = pathname.startsWith("/admin/") ? { href: "/admin", label: "لوحة التحكم" } : undefined;
  const scenic = !pathname.startsWith("/admin");

  return (
    <>
    <nav aria-label="مسار التصفح" className="wrap mt-4">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <li><Link href="/" className="link-draw inline-flex min-h-11 items-center">الرئيسية</Link></li>
        {parent && (
          <>
            <li className="flex items-center gap-2"><span aria-hidden="true">/</span><Link href={parent.href} className="link-draw inline-flex min-h-11 items-center">{parent.label}</Link></li>
          </>
        )}
        <li aria-current="page" className="flex items-center gap-2 font-bold text-nile"><span aria-hidden="true" className="font-normal text-muted">/</span>{title}</li>
      </ol>
    </nav>
    {scenic && <Horizon />}
    </>
  );
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
};

// زر العودة للأعلى يظهر بعد النزول مسافة
export function BackToTop() {
  const show = useSyncExternalStore(subscribe, () => window.scrollY > 700, () => false);
  if (!show) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
      aria-label="العودة لأعلى الصفحة"
      className="fixed bottom-20 end-4 z-[1050] grid size-11 place-items-center rounded-full border-2 border-gold bg-nile text-white sm:bottom-6"
    >
      <ArrowUp size={20} aria-hidden="true" />
    </button>
  );
}
