import Link from "next/link";
import { getCurrentUser } from "@/server/auth";
import { Avatar } from "./avatar";
import { Emblem } from "./emblem";
import { NavLinks, TabBar } from "./nav-links";

// رأس الموقع: الروابط تتغير حسب حالة الدخول والدور
export async function SiteHeader() {
  const user = await getCurrentUser();
  const links = [
    { href: "/", label: "الرئيسية" },
    { href: "/explore", label: "الخريطة" },
    { href: "/passport", label: "جواز السفر" },
    { href: "/contribute", label: "ساهم" },
    ...(user?.role === "ADMIN" ? [{ href: "/admin", label: "لوحة التحكم" }] : []),
  ];

  const account = user ? { href: "/account", label: "حسابي" } : { href: "/login", label: "دخول" };

  return (
    <>
    <TabBar links={[...links, account]} />
    <header className="z-[1100] bg-parchment/90 backdrop-blur-md sm:sticky sm:top-0">
      <div className="band" aria-hidden="true" />
      <div className="border-b border-nile/20 shadow-[0_10px_30px_-26px_rgb(8_47_58/0.6)]">
        <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-1 py-2">
          <Link href="/" className="flex min-h-11 items-center gap-2 font-display text-3xl font-bold text-nile">
            <Emblem size={38} />
            آثاريا
          </Link>
          <NavLinks links={links} />
          <div className="ms-auto flex items-center gap-3">
            {user ? (
              <Link href="/account" className="flex min-h-11 items-center gap-2 text-sm font-medium hover:underline" title="حسابي">
                <Avatar name={user.name} url={user.avatarUrl} />
                <span className="sr-only sm:not-sr-only sm:max-w-40 sm:truncate">{user.name}</span>
              </Link>
            ) : (
              <Link href="/login" className="btn btn-primary max-sm:hidden">دخول</Link>
            )}
          </div>
        </div>
      </div>
    </header>
    </>
  );
}
