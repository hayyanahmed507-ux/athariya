import type { Metadata } from "next";
import { LandmarkForm } from "@/components/landmark-form";
import { STATUS_LABEL } from "@/lib/labels";
import { requirePageUser } from "@/server/guards";
import { listMySubmissions } from "@/server/landmarks";
import { getTaxonomy } from "@/server/taxonomy";

export const metadata: Metadata = { title: "ساهم في آثاريا" };

export default async function ContributePage() {
  await requirePageUser("/contribute");
  const [mine, taxonomy] = await Promise.all([listMySubmissions(), getTaxonomy()]);

  return (
    <div className="wrap mt-8 max-w-3xl">
      <h1 className="text-3xl font-extrabold">ساهم في آثاريا</h1>
      <p className="mt-2 text-muted">أضف مكانًا أو حرفة من بلدك. تُنشر المساهمة بعد مراجعتها.</p>
      <div className="mt-6"><LandmarkForm governorates={taxonomy.governorates} eras={taxonomy.eras} /></div>

      {mine.length > 0 && (
        <section className="mt-10" aria-labelledby="mine">
          <h2 id="mine" className="text-2xl font-extrabold">مساهماتك</h2>
          <ul className="panel mt-4 divide-y divide-line">
            {mine.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 p-4">
                <span className="min-w-0 truncate font-semibold">{l.title}</span>
                <span className="tag shrink-0">{STATUS_LABEL[l.status]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
