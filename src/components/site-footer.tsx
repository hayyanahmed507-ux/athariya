import Link from "next/link";
import { Region } from "@/generated/prisma/enums";
import { REGION_LABEL } from "@/lib/labels";
import { getTaxonomy } from "@/server/taxonomy";
import { Emblem } from "./emblem";

const column = (title: string, links: [string, string][]) => (
  <nav aria-label={title}>
    <h2 className="border-b border-white/25 pb-2 text-xl font-bold !text-gold">{title}</h2>
    <ul className="mt-2">
      {links.map(([href, label]) => (
        <li key={href}>
          <Link href={href} className="link-draw inline-block py-2">{label}</Link>
        </li>
      ))}
    </ul>
  </nav>
);

// تذييل بفهارس سريعة للأقاليم والعصور
export async function SiteFooter() {
  const { eras } = await getTaxonomy();
  return (
    <footer className="on-nile mt-24 bg-nile-deep text-white/90">
      <div className="band" aria-hidden="true" />
      <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="flex items-center gap-3 font-display text-3xl font-bold text-white">
            <Emblem size={44} /> آثاريا
          </p>
          <p className="mt-3 max-w-xs">ذاكرة التراث المصري وحرفه، كما يرويها أهلها.</p>
        </div>
        {column("الأقاليم", Object.values(Region).map((r) => [`/explore?region=${r}`, REGION_LABEL[r]]))}
        {column("العصور", eras.map((e) => [`/explore?era=${e.code}`, e.name]))}
        {column("آثاريا", [
          ["/explore", "الخريطة التفاعلية"],
          ["/passport", "جواز السفر"],
          ["/contribute", "أضف معلمًا أو حرفة"],
        ])}
      </div>
    </footer>
  );
}
