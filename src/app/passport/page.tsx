import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCelebration } from "@/components/badge-celebration";
import { LandmarkCard } from "@/components/landmark-card";
import { Medal } from "@/components/medal";
import { PassportBook } from "@/components/passport-book";
import { FadeInView } from "@/components/FadeInView";
import { StaggerContainer, StaggerItem } from "@/components/StaggerContainer";
import { date, num, REGION_LABEL } from "@/lib/labels";
import { requirePageUser } from "@/server/guards";
import { getMyPassport } from "@/server/passport";

export const metadata: Metadata = { title: "جواز السفر" };

export default async function PassportPage() {
  await requirePageUser("/passport");
  const { user, stamps, badges, ranks, regions, remaining, earned, total } = await getMyPassport();
  const rank = ranks.findLast((r) => stamps.length >= r.minStamps) ?? ranks[0];
  const nextRank = ranks.find((r) => r.minStamps > stamps.length);
  // الوسام الأقرب للاكتمال
  const goal = badges.filter((b) => !b.earnedAt).sort((a, b) => b.have / b.need - a.have / a.need || a.need - b.need)[0];

  return (
    <div className="wrap mt-8">
      <BadgeCelebration badges={badges.filter((b) => b.unseen).map(({ id, title, how, motif }) => ({ id, title, how, motif }))} />

      <header className="on-nile passport-cover p-7 text-white sm:p-10">
        <Link href="/account" className="link-draw float-end inline-flex min-h-11 items-center text-sm">تعديل الاسم والصورة</Link>
        <h1 className="text-4xl font-bold !text-white">جواز سفر {user.name}</h1>
        <p className="mt-2 text-xl font-bold text-gold">{rank?.name}</p>
        <p className="mt-3">
          زرت {num(earned)} من {num(total)} معلمًا.
          {nextRank && ` تبقّى ${num(nextRank.minStamps - stamps.length)} لتصبح "${nextRank.name}".`}
        </p>
        <progress className="bar mt-3 h-3 w-full" max={total || 1} value={earned} aria-label="التقدم الكلي" />
        <ol className="mt-5 grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
          {ranks.map((r) => (
            <li key={r.name} className={`border p-2 ${stamps.length >= r.minStamps ? "border-gold bg-gold font-bold text-nile-deep" : "border-white/30"}`}>
              {r.name}
              <span className="block text-xs">من {num(r.minStamps)} أختام</span>
            </li>
          ))}
        </ol>
      </header>

      {goal && (
        <section className="panel mt-6 flex flex-wrap items-center gap-5 p-5" aria-labelledby="goal">
          <Medal motif={goal.motif} earned={false} className="h-24 w-20" />
          <div className="min-w-0 flex-1 basis-60">
            <p className="text-sm font-bold text-clay">وسامك القادم</p>
            <h2 id="goal" className="text-2xl font-bold">{goal.title}</h2>
            <p>{goal.how}</p>
            <div className="mt-2 flex items-center gap-3">
              <progress className="bar h-2 flex-1" max={goal.need} value={goal.have} aria-label={goal.title} />
              <span className="tabular-nums">{num(goal.have)} من {num(goal.need)}</span>
            </div>
          </div>
          <Link href="/explore" className="btn btn-primary">ابحث عن مكان</Link>
        </section>
      )}

      <div className="mt-10">
        <PassportBook
          data={{
            holder: user.name,
            number: `SN-${user.id.slice(-6).toUpperCase()}`,
            issued: date(user.createdAt),
            rank: rank?.name ?? "",
            photo: user.avatarUrl,
            badges: badges.map((b) => ({ id: b.id, title: b.title, how: b.how, motif: b.motif, have: b.have, need: b.need, earned: b.earnedAt ? date(b.earnedAt) : null })),
            stamps: stamps.map((s) => ({
              id: s.id,
              title: s.landmark.title,
              place: s.landmark.governorateRef.name,
              date: date(s.earnedAt),
              verified: s.verifiedByGps,
              href: s.landmark.archivedAt ? null : `/landmarks/${s.landmark.id}`,
            })),
          }}
        />
      </div>

      <FadeInView>
        <section className="mt-14" aria-labelledby="regions">
          <div className="section-head"><h2 id="regions" className="text-3xl font-bold">رحلتك عبر الأقاليم</h2></div>
          <StaggerContainer as="ul" className="panel mt-4 divide-y divide-line">
            {regions.map((r) => {
              const done = r.total > 0 && r.earned === r.total;
              return (
                <StaggerItem as="li" key={r.region} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                  <Link href={`/explore?region=${r.region}`} className="flex min-h-11 w-48 items-center font-bold underline-offset-4 hover:underline">
                    {REGION_LABEL[r.region]}
                  </Link>
                  <progress className="bar h-2 min-w-32 flex-1" max={r.total || 1} value={r.earned} aria-label={REGION_LABEL[r.region]} />
                  <span className="tabular-nums">{num(r.earned)} من {num(r.total)}</span>
                  {done && <span className="tag !bg-gold !text-nile-deep">اكتمل</span>}
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </section>
      </FadeInView>

      {remaining.length > 0 && (
        <section className="mt-14" aria-labelledby="next">
          <div className="section-head">
            <h2 id="next" className="text-3xl font-bold">وجهتك القادمة</h2>
            <Link href="/explore" className="link-draw font-semibold text-bronze">كل الأماكن</Link>
          </div>
          <StaggerContainer as="ul" className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {remaining.slice(0, 3).map((l) => (
              <StaggerItem as="li" key={l.id}><LandmarkCard landmark={l} /></StaggerItem>
            ))}
          </StaggerContainer>
        </section>
      )}
    </div>
  );
}
