"use client";

import { BookOpen, CirclePlus, House, LogIn, Map, Settings, UserRound } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLink = { href: string; label: string };

const ICONS: Record<string, typeof House> = {
  "/": House,
  "/explore": Map,
  "/passport": BookOpen,
  "/contribute": CirclePlus,
  "/admin": Settings,
  "/account": UserRound,
  "/login": LogIn,
};

// صفحات المعالم تتبع قسم الخريطة حتى يعرف الزائر أين هو دائمًا
const isActive = (pathname: string, href: string) =>
  href === "/"
    ? pathname === "/"
    : pathname.startsWith(href) || (href === "/explore" && pathname.startsWith("/landmarks"));

export function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="التنقل الرئيسي" className="hidden gap-1 sm:flex">
      {links.map((l) => {
        const active = isActive(pathname, l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className="relative flex min-h-11 items-center whitespace-nowrap px-3 font-medium text-ink hover:bg-sand aria-[current=page]:font-bold aria-[current=page]:text-nile"
          >
            {/* المؤشر ينزلق بين الروابط */}
            {active && (
              <motion.span layoutId="nav-pill" aria-hidden="true" className="absolute inset-x-2 bottom-0 h-[3px] bg-gold" />
            )}
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

// على الهاتف: شريط ثابت أسفل الشاشة يظهر في كل صفحة
export function TabBar({ links }: { links: NavLink[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="التنقل السريع" className="fixed inset-x-0 bottom-0 z-[1100] flex border-t-4 border-double border-nile bg-parchment pb-[env(safe-area-inset-bottom)] sm:hidden">
      {links.map((l) => {
        const Icon = ICONS[l.href] ?? House;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={isActive(pathname, l.href) ? "page" : undefined}
            className="grid min-h-14 min-w-0 flex-1 content-center justify-items-center gap-0.5 border-t-4 border-transparent text-xs font-medium text-muted aria-[current=page]:border-gold aria-[current=page]:bg-sand aria-[current=page]:font-bold aria-[current=page]:text-nile"
          >
            <Icon size={20} aria-hidden="true" />
            <span className="max-w-full truncate">{l.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
