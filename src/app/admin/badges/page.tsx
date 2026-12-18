import type { Metadata } from "next";
import { BadgeForm, RankForm } from "@/components/badge-forms";
import { Medal } from "@/components/medal";
import { num, RULE_LABEL } from "@/lib/labels";
import { requirePageAdmin } from "@/server/guards";
import { listManagedBadges } from "@/server/badges";

export const metadata: Metadata = { title: "الأوسمة والألقاب" };

export default async function BadgesPage() {
  await requirePageAdmin("/admin/badges");
  const { badges, ranks, eras, places, governorates } = await listManagedBadges();

  return (
    <div className="wrap mt-8 max-w-3xl">
      <div className="section-head">
        <h1 className="text-4xl font-bold">الأوسمة والألقاب</h1>
      </div>

      <section className="mt-8" aria-labelledby="ranks">
        <h2 id="ranks" className="text-2xl font-bold">ألقاب الرحّالة ({num(ranks.length)})</h2>
        <ul className="panel mt-3 divide-y divide-line">
          {[undefined, ...ranks].map((r) => (
            <li key={r?.id ?? "new"}>
              <details className="px-4">
                <summary className="flex min-h-12 cursor-pointer flex-wrap items-center justify-between gap-2 font-bold">
                  {r?.name ?? "+ إضافة لقب"}
                  {r && <span className="text-sm font-normal text-muted">من {num(r.minStamps)} أختام</span>}
                </summary>
                <RankForm key={r ? `${r.name}-${r.minStamps}` : "new"} values={r} />
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10" aria-labelledby="badges">
        <h2 id="badges" className="text-2xl font-bold">الأوسمة ({num(badges.length)})</h2>
        <ul className="panel mt-3 divide-y divide-line">
          {[undefined, ...badges].map((b) => (
            <li key={b?.id ?? "new"}>
              <details className="px-4">
                <summary className="flex min-h-14 cursor-pointer items-center gap-3 font-bold">
                  {b && <Medal motif={b.motif} earned={b.active} className="h-10 w-9 shrink-0" />}
                  <span className="min-w-0 flex-1">{b?.title ?? "+ إضافة وسام"}</span>
                  {b && <span className="text-sm font-normal text-muted">{b.active ? RULE_LABEL[b.rule] : "مخفي"}</span>}
                </summary>
                <BadgeForm values={b} eras={eras} places={places} governorates={governorates} />
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
