import type { Metadata } from "next";
import { EraForm, GovernorateForm } from "@/components/taxonomy-forms";
import { num, REGION_LABEL } from "@/lib/labels";
import { requirePageAdmin } from "@/server/guards";
import { listManagedTaxonomy } from "@/server/taxonomy";

export const metadata: Metadata = { title: "المحافظات والعصور" };

export default async function ListsPage() {
  await requirePageAdmin("/admin/lists");
  const { governorates, eras } = await listManagedTaxonomy();

  const row = (key: string, title: string, note: string, form: React.ReactNode) => (
    <li key={key}>
      <details className="px-4">
        <summary className="flex min-h-12 cursor-pointer flex-wrap items-center justify-between gap-2 font-bold">
          {title}
          <span className="text-sm font-normal text-muted">{note}</span>
        </summary>
        {form}
      </details>
    </li>
  );

  return (
    <div className="wrap mt-8 max-w-3xl">
      <div className="section-head">
        <h1 className="text-4xl font-bold">المحافظات والعصور</h1>
      </div>

      <section className="mt-8" aria-labelledby="eras">
        <h2 id="eras" className="text-2xl font-bold">العصور والحرف ({num(eras.length)})</h2>
        <ul className="panel mt-3 divide-y divide-line">
          {row("new", "+ إضافة عصر أو حرفة", "", <EraForm />)}
          {eras.map(({ _count, ...e }) =>
            row(e.code, e.name, `الأماكن: ${num(_count.landmarks)}`, <EraForm key={`${e.code}-${e.name}`} values={e} inUse={_count.landmarks} />),
          )}
        </ul>
      </section>

      <section className="mt-10" aria-labelledby="governorates">
        <h2 id="governorates" className="text-2xl font-bold">المحافظات ({num(governorates.length)})</h2>
        <ul className="panel mt-3 divide-y divide-line">
          {row("new", "+ إضافة محافظة", "", <GovernorateForm />)}
          {governorates.map(({ _count, ...g }) =>
            row(g.code, g.name, `${REGION_LABEL[g.region]} · الأماكن: ${num(_count.landmarks)}`, <GovernorateForm values={g} inUse={_count.landmarks} />),
          )}
        </ul>
      </section>
    </div>
  );
}
