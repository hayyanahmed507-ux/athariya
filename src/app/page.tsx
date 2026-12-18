import Image from "next/image";
import { LandmarkImage } from "@/components/LandmarkImage";
import Link from "next/link";
import { EraGlyph, Journey, RiverDivider, Seal, Ticker } from "@/components/graphics";
import { HeroScene } from "@/components/hero-scene";
import { FadeInView } from "@/components/FadeInView";
import { StaggerContainer, StaggerItem } from "@/components/StaggerContainer";
import { SectionTransition } from "@/components/SectionTransition";
import { SiteMap } from "@/components/site-map";
import { Region } from "@/generated/prisma/enums";
import { num, REGION_LABEL } from "@/lib/labels";
import { getTaxonomy } from "@/server/taxonomy";
import { getApprovedLandmark, getHomeStats, listApprovedLandmarks } from "@/server/landmarks";

export default async function HomePage() {
  const [stats, landmarks, { governorates, eras }] = await Promise.all([getHomeStats(), listApprovedLandmarks(), getTaxonomy()]);
  const entries = landmarks;
  // الكنوز الخفية: المهدد بالاندثار أولًا، ولا تُعرض هنا إلا أماكن لها صورتها الحقيقية
  const [lead, ...others] = entries
    .filter((l) => !l.standInFrom && !l.imageUrl.startsWith("/images/landmarks/"))
    .sort((a, b) => Number(b.isEndangered) - Number(a.isEndangered));
  // الحكاية لا تأتي مع القائمة: نقرأها للمعلم المعروض وحده
  const story = lead ? (await getApprovedLandmark(lead.id))?.historicalStory : undefined;
  const inGovernorate = (g: string) => entries.filter((l) => l.governorate === g).length;

  return (
    <>
      <section className="hero-glow wrap grid items-center gap-10 py-10 lg:grid-cols-[1fr_1.15fr] lg:py-14">
        <div className="hero-copy">
          <h1 className="text-7xl font-bold sm:text-8xl">آثاريا</h1>
          <p className="mt-3 max-w-xl text-xl">
            سجل رقمي حي لتراث مصر وحرفها التقليدية. اقرأ الحكاية واسمعها، ثم زر المكان واختم جواز سفرك.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/explore" className="btn btn-primary">استكشف الخريطة</Link>
            <Link href="/passport" className="btn btn-outline">افتح جواز سفرك</Link>
          </div>
          {/* بحث مباشر من الصفحة الأولى: ينقل إلى الخريطة بنفس الكلمة */}
          <form action="/explore" role="search" className="mt-4 flex max-w-md gap-2">
            <input type="search" name="q" maxLength={60} aria-label="ابحث عن معلم أو حرفة" placeholder="ابحث: فخار، معبد، واحة…" className="input" />
            <button type="submit" className="btn btn-gold shrink-0">ابحث</button>
          </form>
          {/* فهرس بأرقام حية من قاعدة البيانات */}
          <StaggerContainer as="dl" className="mt-8 max-w-md border-y-4 border-double border-nile py-2 text-lg">
            {[
              ["معالم آثاريا", stats.landmarks, ""],
              ["محافظات ممثلة", stats.governorates, `من ${num(governorates.length)}`],
              ["أختام في جوازات الزوار", stats.stamps, ""],
            ].map(([label, value, suffix]) => (
              <StaggerItem key={String(label)} className="leader py-1">
                <dt>{label}</dt>
                <dd className="font-bold tabular-nums text-nile">
                  {num(Number(value))} <span className="font-normal text-muted">{suffix}</span>
                </dd>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
        <div className="relative">
          <HeroScene />
          <Seal className="absolute -top-7 -start-3 w-24 sm:-start-10 sm:w-32" />
        </div>
      </section>

      <Ticker items={entries.slice(0, 16).map((l) => l.title)} />

      <SectionTransition>
        <section className="wrap mt-20 sm:mt-28" aria-labelledby="how">
          <div className="section-head">
            <h2 id="how" className="text-4xl font-bold">كيف تعمل الرحلة</h2>
          </div>
          <Journey />
        </section>
      </SectionTransition>

      {lead && (
        <SectionTransition>
          <section className="wrap mt-20 sm:mt-28" aria-labelledby="pages">
            <div className="section-head">
              <h2 id="pages" className="text-4xl font-bold">من صفحات آثاريا</h2>
              <Link href="/explore" className="link-draw inline-flex min-h-11 items-center font-semibold text-bronze">كل المعالم ({num(entries.length)})</Link>
            </div>
            <div className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
              <FadeInView className="h-full">
                <Link href={`/landmarks/${lead.id}`} className="panel group block h-full p-3">
                  <span className="plate block">
                    <span className="block overflow-hidden">
                      <LandmarkImage src={lead.imageUrl} standIn={!!lead.standInFrom} title={lead.title} governorate={lead.governorateRef.name} era={lead.era} width={800} height={500} className="aspect-[8/5] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </span>
                  </span>
                  <span className="mt-4 block text-sm text-muted">
                    {lead.governorateRef.name} · {lead.eraRef.name}
                  </span>
                  <h3 className="text-3xl font-bold group-hover:underline">{lead.title}</h3>
                  <span className="mt-1 line-clamp-3 block">{story ?? lead.description}</span>
                </Link>
              </FadeInView>
              {/* العمودان بارتفاع واحد: تتقاسم الصفوف المسافة بالتساوي */}
              <StaggerContainer as="ul" className="panel flex flex-col divide-y divide-line px-3">
                {others.slice(0, 4).map((l) => (
                  <StaggerItem as="li" key={l.id} className="flex flex-1 items-center">
                      <Link href={`/landmarks/${l.id}`} className="group flex w-full items-center gap-4 py-4">
                        <LandmarkImage src={l.imageUrl} standIn={!!l.standInFrom} title={l.title} governorate={l.governorateRef.name} era={l.era} width={200} height={200} className="size-28 shrink-0 border border-nile object-cover sm:size-32" />
                        <span className="min-w-0">
                          <span className="block text-sm text-muted">{l.governorateRef.name}</span>
                          <h3 className="text-xl font-bold group-hover:underline">{l.title}</h3>
                          <span className="line-clamp-2 text-sm">{l.description}</span>
                        </span>
                      </Link>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </section>
        </SectionTransition>
      )}

      <SectionTransition>
        <section className="on-nile mt-24 bg-nile text-white" aria-labelledby="atlas">
          <div className="band" aria-hidden="true" />
          <div className="wrap grid gap-10 py-16 lg:grid-cols-[1.7fr_1fr]">
            <div>
              <h2 id="atlas" className="text-4xl font-bold !text-white">أطلس آثاريا</h2>
              <p className="mt-2 max-w-md text-white/90">كل معلم في موقعه الحقيقي على ضفاف النيل وما بعدها.</p>
              <div className="mt-6 border border-white/30 p-1 sm:p-3">
                <SiteMap points={entries} />
              </div>
            </div>
            <div className="self-end">
              <div className="max-h-[34rem] overflow-y-auto pe-2" tabIndex={0} role="region" aria-label="فهرس المعالم">
              <ol className="columns-1 gap-8 sm:columns-2 lg:columns-1">
                {entries.slice(0, 60).map((l) => (
                  <li key={l.id} className="break-inside-avoid border-b border-white/15">
                    <Link href={`/landmarks/${l.id}`} className="flex gap-3 py-1.5 hover:text-gold">
                      <span className="shrink-0 text-gold" aria-hidden="true">◆</span>
                      <span className="min-w-0 truncate">{l.title}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              <Link href="/explore" className="mt-3 inline-block py-2 font-semibold text-gold underline underline-offset-4">كل المعالم ({num(entries.length)})</Link>
            </div>
            </div>
          </div>
        </section>
      </SectionTransition>

      <RiverDivider />

      {/* فهرس المحافظات الكاملة: يبين ما سُجل وما ينتظر */}
      <SectionTransition>
        <section className="wrap mt-20 sm:mt-28" aria-labelledby="governorates">
          <div className="section-head">
            <h2 id="governorates" className="text-4xl font-bold">فهرس المحافظات</h2>
            <Link href="/contribute" className="link-draw inline-flex min-h-11 items-center font-semibold text-bronze">أضف لمحافظتك</Link>
          </div>
          <StaggerContainer className="mt-6 columns-1 gap-10 sm:columns-2 lg:columns-3">
            {Object.values(Region).map((region) => (
              <StaggerItem key={region} className="mb-8 break-inside-avoid">
                <h3 className="border-b border-nile pb-1 text-2xl font-bold">{REGION_LABEL[region]}</h3>
                <ul className="mt-2">
                  {governorates
                    .filter((g) => g.region === region)
                    .map(({ code: g, name }) => (
                      <li key={g}>
                        <Link href={`/explore?governorate=${g}`} className={`leader py-0.5 hover:text-bronze ${inGovernorate(g) ? "font-semibold" : "text-muted"}`}>
                          <span>{name}</span>
                          <span className="tabular-nums">{inGovernorate(g) ? num(inGovernorate(g)) : "—"}</span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>
      </SectionTransition>

      <SectionTransition>
        <section className="wrap mt-16" aria-labelledby="eras">
          <div className="section-head">
            <h2 id="eras" className="text-4xl font-bold">عصور آثاريا</h2>
          </div>
          <ul className="divide-y divide-line border-b border-line">
            {eras.map((era) => (
              <li key={era.code}>
                <FadeInView>
                  <Link href={`/explore?era=${era.code}`} className="group grid items-center gap-x-6 gap-y-2 py-4 sm:grid-cols-[4rem_9rem_12rem_1fr_auto]">
                    <EraGlyph era={era.art} className="size-14 text-clay" />
                    <Image src={`/images/landmarks/${era.art.toLowerCase()}.svg`} alt="" width={288} height={180} unoptimized className="aspect-[8/5] w-36 border border-nile object-cover" />
                    <span>
                      <h3 className="text-2xl font-bold group-hover:underline">{era.name}</h3>
                      <span className="text-sm text-bronze">{era.period}</span>
                    </span>
                    <span>{era.blurb}</span>
                    <span className="tag">المعالم: {num(entries.filter((l) => l.era === era.code).length)}</span>
                  </Link>
                </FadeInView>
              </li>
            ))}
          </ul>
        </section>
      </SectionTransition>
    </>
  );
}
