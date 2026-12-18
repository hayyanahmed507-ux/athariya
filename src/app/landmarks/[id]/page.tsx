import { MapPin, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AudioPlayer } from "@/components/audio-player";
import { narrationEnabled, narrationKey, narrationText } from "@/server/narration";
import { FadeInView } from "@/components/FadeInView";
import { ReadingProgress } from "@/components/motion-bits";
import { StampButton } from "@/components/stamp-button";
import { EraGlyph } from "@/components/graphics";
import { LandmarkCard } from "@/components/landmark-card";
import { LandmarkImage } from "@/components/LandmarkImage";
import { distanceMeters } from "@/lib/geo";
import { distanceLabel, num, REGION_LABEL } from "@/lib/labels";
import { getCurrentUser } from "@/server/auth";
import { getApprovedLandmark, listApprovedLandmarks } from "@/server/landmarks";
import { hasStamp } from "@/server/passport";

export async function generateMetadata({ params }: PageProps<"/landmarks/[id]">): Promise<Metadata> {
  const landmark = await getApprovedLandmark((await params).id);
  return { title: landmark?.title ?? "معلم غير موجود", description: landmark?.description };
}

// صفحة حكاية المعلم
export default async function LandmarkPage({ params }: PageProps<"/landmarks/[id]">) {
  const landmark = await getApprovedLandmark((await params).id);
  if (!landmark) notFound();
  const user = await getCurrentUser();
  const stamped = user ? await hasStamp(user.id, landmark.id) : false;

  // أقرب ثلاثة معالم
  const entries = await listApprovedLandmarks();
  const away = (l: { latitude: number; longitude: number }) =>
    distanceMeters(landmark.latitude, landmark.longitude, l.latitude, l.longitude);
  const nearby = entries.filter((l) => l.id !== landmark.id).sort((a, b) => away(a) - away(b)).slice(0, 3);
  const cairo = distanceMeters(30.0444, 31.2357, landmark.latitude, landmark.longitude);

  return (
    <article className="wrap mt-8">
      <ReadingProgress />
      <nav aria-label="مسار التصفح" className="mb-2 flex flex-wrap items-center gap-2 text-sm text-muted">
        <Link href="/" className="link-draw inline-flex min-h-11 items-center">الرئيسية</Link>
        <span className="flex items-center gap-2"><span aria-hidden="true">/</span><Link href="/explore" className="link-draw inline-flex min-h-11 items-center">الخريطة</Link></span>
        <span className="flex items-center gap-2"><span aria-hidden="true">/</span><Link href={`/explore?region=${landmark.region}`} className="link-draw inline-flex min-h-11 items-center">{REGION_LABEL[landmark.region]}</Link></span>
        <span className="flex items-center gap-2"><span aria-hidden="true">/</span><span aria-current="page" className="font-bold text-nile">{landmark.title}</span></span>
      </nav>
      <figure>
        <div className="plate"><div className="overflow-hidden">
        <LandmarkImage
          src={landmark.imageUrl}
          standIn={!!landmark.standInFrom}
          title={landmark.title}
          governorate={landmark.governorateRef.name}
          era={landmark.era}
          alt={landmark.standInFrom ? `صورة تعبيرية من ${landmark.standInFrom}` : landmark.title}
          width={1600}
          height={900}
          preload
          className="aspect-video max-h-[28rem] w-full object-cover"
        />
        </div></div>
        {(landmark.imageCredit || landmark.standInFrom) && (
          <figcaption className="mt-1 text-sm text-muted">
            {landmark.standInFrom && <>صورة تعبيرية من «{landmark.standInFrom}» وليست لهذا المكان. </>}
            {landmark.imageCredit && <>تصوير: {landmark.imageCredit}</>}
          </figcaption>
        )}
      </figure>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0">
          <EraGlyph era={landmark.eraRef.art} className="size-16 text-clay" />
          <h1 className="text-5xl font-bold break-words">{landmark.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-2">
            <span className="tag">{landmark.eraRef.name}</span>
            <Link className="tag underline-offset-4 hover:underline" href={`/explore?governorate=${landmark.governorate}`}>
              <MapPin size={14} aria-hidden="true" /> {landmark.governorateRef.name}
            </Link>
            <span className="tag">{REGION_LABEL[landmark.region]}</span>
          </p>
          <p className="mt-5 max-w-[65ch] text-xl font-semibold break-words">{landmark.description}</p>
          <FadeInView>
          <h2 className="mt-8 border-b-4 border-double border-nile pb-1 text-3xl font-bold">الحكاية</h2>
          <p className="mt-3 max-w-[65ch] text-lg whitespace-pre-line break-words">{landmark.historicalStory}</p>
          {/* المعالم المستوردة نصها من ويكيبيديا، ورخصته تشترط ذكر المصدر */}
          {landmark.id.startsWith("lm-wd-") && (
            <p className="mt-2 text-sm text-muted">
              المصدر:{" "}
              <a className="link-draw font-semibold text-bronze" href={`https://www.wikidata.org/wiki/Special:GoToLinkedPage/arwiki/${landmark.id.slice(6)}`} target="_blank" rel="noopener noreferrer">
                ويكيبيديا العربية
              </a>{" "}
              (رخصة CC BY-SA)
            </p>
          )}
          </FadeInView>
        </div>

        <aside className="grid content-start gap-5">
          <section className="panel p-5" aria-labelledby="card">
            <h2 id="card" className="border-b border-nile pb-1 text-2xl font-bold">بطاقة المعلم</h2>
            <dl className="facts text-sm">
              {[
                ["المحافظة", landmark.governorateRef.name],
                ["الإقليم", REGION_LABEL[landmark.region]],
                ["التصنيف", landmark.eraRef.name],
                ["من القاهرة", `${distanceLabel(cairo)} تقريبًا`],
                ["نطاق الختم", `${num(landmark.checkInRadiusM)} م`],
              ].map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
              <div><dt>الإحداثيات</dt><dd dir="ltr">{landmark.latitude.toFixed(4)}, {landmark.longitude.toFixed(4)}</dd></div>
            </dl>
            <a className="btn btn-outline mt-3 w-full" href={`https://www.openstreetmap.org/?mlat=${landmark.latitude}&mlon=${landmark.longitude}#map=14/${landmark.latitude}/${landmark.longitude}`} target="_blank" rel="noopener noreferrer">
              افتح الموقع على الخريطة
            </a>
          </section>
          <AudioPlayer
            text={narrationText(landmark)}
            src={
              narrationEnabled() && landmark.status === "APPROVED"
                ? `/landmarks/${landmark.id}/audio?v=${narrationKey(narrationText(landmark))}`
                : undefined
            }
          />
          <StampButton
            landmarkId={landmark.id}
            signedIn={Boolean(user)}
            stamped={stamped}
            demo={process.env.DEMO_CHECKIN === "true"}
          />
          {landmark.isEndangered && (
            <section className="rounded-2xl border border-danger/40 bg-[#f8e9e6] p-5">
              <h2 className="flex items-center gap-2 text-lg font-extrabold !text-danger">
                <TriangleAlert size={20} aria-hidden="true" /> تراث مهدد بالاندثار
              </h2>
              {landmark.supportTip && <p className="mt-2 break-words">{landmark.supportTip}</p>}
            </section>
          )}
        </aside>
      </div>
      {nearby.length > 0 && (
        <section className="mt-16" aria-labelledby="nearby">
          <div className="section-head"><h2 id="nearby" className="text-3xl font-bold">بالقرب من هنا</h2></div>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {nearby.map((l) => (
              <li key={l.id}><LandmarkCard landmark={l} distance={away(l)} /></li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
