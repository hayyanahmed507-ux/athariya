import type { Metadata } from "next";
import Link from "next/link";
import { ManageButtons, ReviewButtons } from "@/components/admin-actions";
import { LandmarkImage } from "@/components/LandmarkImage";
import { date, num } from "@/lib/labels";
import { requirePageAdmin } from "@/server/guards";
import { listManagedLandmarks, listPendingLandmarks } from "@/server/landmarks";

export const metadata: Metadata = { title: "لوحة التحكم" };

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await requirePageAdmin();
  const { saved, q: rawQ, page: rawPage } = await searchParams;
  const [pending, managed] = await Promise.all([listPendingLandmarks(), listManagedLandmarks()]);

  // القائمة طويلة: بحث وصفحات بدل عرضها كلها
  const q = (typeof rawQ === "string" ? rawQ : "").slice(0, 60).trim();
  const found = q ? managed.filter((l) => `${l.title} ${l.governorateRef.name}`.includes(q)) : managed;
  const pages = Math.max(1, Math.ceil(found.length / 30));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(rawPage)) || 1));
  const href = (p: number) => `/admin?${new URLSearchParams({ ...(q && { q }), page: String(p) })}`;

  return (
    <div className="wrap mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">لوحة التحكم</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/lists" className="btn btn-outline">المحافظات والعصور</Link>
          <Link href="/admin/badges" className="btn btn-outline">الأوسمة والألقاب</Link>
          <Link href="/admin/new" className="btn btn-gold">إضافة معلم</Link>
        </div>
      </div>

      {saved && <p role="status" className="panel mt-4 p-4 font-bold text-success">حُفظ المعلم.</p>}

      <section className="mt-8" aria-labelledby="pending">
        <h2 id="pending" className="text-2xl font-extrabold">بانتظار المراجعة ({num(pending.length)})</h2>
        {pending.length === 0 && <p className="mt-3 text-muted">لا توجد مساهمات جديدة.</p>}
        <ul className="mt-4 grid gap-4">
          {pending.map((l) => (
            <li key={l.id} className="panel grid gap-4 p-5 md:grid-cols-[12rem_1fr]">
              <LandmarkImage src={l.imageUrl} title={l.title} governorate={l.governorateRef.name} era={l.era} alt={l.title} width={384} height={240} className="aspect-[8/5] w-full rounded-xl object-cover" />
              <div className="min-w-0 break-words">
                <h3 className="text-xl font-bold">{l.title}</h3>
                <p className="text-sm text-muted">
                  {l.governorateRef.name} · {l.eraRef.name} · من {l.submittedBy?.name ?? "مستخدم محذوف"} · {date(l.createdAt)}
                </p>
                <p className="mt-2">{l.description}</p>
                <details className="my-2">
                  <summary className="cursor-pointer font-bold text-bronze">عرض الحكاية كاملة</summary>
                  <p className="mt-2 whitespace-pre-line">{l.historicalStory}</p>
                  <p className="mt-2 text-muted">{l.audioText}</p>
                  <p className="mt-2 text-muted" dir="ltr">{l.latitude}, {l.longitude}</p>
                </details>
                <div className="flex flex-wrap gap-2">
                  <ReviewButtons landmarkId={l.id} />
                  <Link href={`/admin/${l.id}`} className="btn btn-outline">تعديل</Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="all">
        <h2 id="all" className="text-2xl font-extrabold">المعالم المنشورة والمؤرشفة ({num(managed.length)})</h2>
        <form role="search" className="mt-4 flex max-w-md gap-2">
          <input type="search" name="q" defaultValue={q} maxLength={60} aria-label="ابحث باسم المعلم أو المحافظة" placeholder="اسم المعلم أو المحافظة" className="input" />
          <button type="submit" className="btn btn-primary shrink-0">ابحث</button>
        </form>
        {found.length === 0 && <p className="mt-3 text-muted">لا توجد معالم بهذا الاسم.</p>}
        <ul className="panel mt-4 divide-y divide-line">
          {found.slice((page - 1) * 30, page * 30).map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1 basis-64">
                <p className="truncate font-bold">{l.title}</p>
                <p className="text-sm text-muted">
                  {l.governorateRef.name} · الأختام: {num(l._count.stamps)}
                  {l.archivedAt && <span className="tag ms-2">مؤرشف</span>}
                </p>
              </div>
              <Link href={`/admin/${l.id}`} className="btn btn-outline">تعديل</Link>
              <ManageButtons landmarkId={l.id} archived={Boolean(l.archivedAt)} stamps={l._count.stamps} />
            </li>
          ))}
        </ul>
        {pages > 1 && (
          <nav aria-label="صفحات المعالم" className="mt-4 flex items-center justify-center gap-4">
            {page > 1 && <Link href={href(page - 1)} className="btn btn-outline">السابقة</Link>}
            <span>صفحة {num(page)} من {num(pages)}</span>
            {page < pages && <Link href={href(page + 1)} className="btn btn-outline">التالية</Link>}
          </nav>
        )}
      </section>
    </div>
  );
}
