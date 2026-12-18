// يملأ صور المعالم التي بلا صورة من ويكيبيديا: العربية أولًا ثم الإنجليزية.
// التشغيل: npm run images   (يمكن تكراره، ولا يلمس معلمًا له صورة)
import "dotenv/config";
import { databaseAdapter } from "../src/lib/db-adapter";
import { PrismaClient } from "../src/generated/prisma/client";
// معالم رُفضت صور مقالاتها بعد المراجعة بالعين
import rejectedIds from "../prisma/data/rejected-images.json";

const prisma = new PrismaClient({
  adapter: databaseAdapter(),
});

const DELAY_MS = 1000;
const BATCH = 40; // عدة عناوين في الطلب الواحد تخفف الضغط على الخادم
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// خرائط وأعلام وشعارات ليست صورًا للمكان
const NOT_A_PHOTO = /\.(svg|gif|tiff?|pdf)$|map|locator|flag|logo|coat_of_arms|seal|carte|plan|lepsius|_anc_|river_war|lower_nile|bay\.png|مركز|خريطة|شعار/i;
// صور ليست للمكان نفسه، استُبعدت بعد المراجعة بالعين
const REJECTED = /Dancing_girl|جمال_عبد_الناصر|Province_De|TT81\.jpg/i;

interface Page {
  title: string;
  missing?: boolean;
  pageimage?: string;
  thumbnail?: { source: string };
  coordinates?: { lat: number; lon: number }[];
  langlinks?: { title: string }[];
  imageinfo?: { extmetadata?: Record<string, { value: string } | undefined> }[];
}
interface Answer {
  query?: { pages?: Page[]; normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[] };
}

async function request(host: string, params: Record<string, string>): Promise<Answer> {
  const body = new URLSearchParams({ action: "query", format: "json", formatversion: "2", redirects: "1", ...params });
  for (let attempt = 1; attempt <= 6; attempt++) {
    await sleep(DELAY_MS);
    let wait = 5000 * attempt;
    try {
      const res = await fetch(`https://${host}/w/api.php`, {
        method: "POST",
        body,
        headers: { "User-Agent": "HeritageImageFetcher/1.0 (educational project)" },
        signal: AbortSignal.timeout(30_000),
      });
      if (res.ok) return (await res.json()) as Answer;
      wait = Math.max(wait, Number(res.headers.get("retry-after") ?? 0) * 1000);
    } catch {
      // انقطاع مؤقت: نعيد المحاولة
    }
    await sleep(wait);
  }
  console.warn(`${host}: gave up on one batch`);
  return {};
}

// يعيد لكل عنوان مطلوب صفحته، متتبعًا التطبيع والتحويلات
async function pagesFor(host: string, titles: string[], params: Record<string, string>) {
  const found = new Map<string, Page>();
  for (let i = 0; i < titles.length; i += BATCH) {
    const batch = titles.slice(i, i + BATCH);
    const { query } = await request(host, { ...params, titles: batch.join("|") });
    const alias = new Map([...(query?.normalized ?? []), ...(query?.redirects ?? [])].map((x) => [x.from, x.to]));
    const byTitle = new Map((query?.pages ?? []).map((p) => [p.title, p]));
    for (const asked of batch) {
      let title = asked;
      for (let hop = 0; hop < 3; hop++) title = alias.get(title) ?? title;
      const page = byTitle.get(title);
      if (page && !page.missing) found.set(asked, page);
    }
    console.log(`${host}: ${Math.min(i + BATCH, titles.length)}/${titles.length}`);
  }
  return found;
}

const kmBetween = (a: { latitude: number; longitude: number }, b: { lat: number; lon: number }) =>
  Math.hypot((b.lat - a.latitude) * 111, (b.lon - a.longitude) * 96);

const plain = (html = "") => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

async function main() {
  const places = await prisma.landmark.findMany({
    where: { OR: [{ imageUrl: "" }, { imageUrl: { startsWith: "/images/landmarks/" } }] },
    select: { id: true, title: true, latitude: true, longitude: true },
  });
  console.log(`${places.length} landmarks without a photo`);
  const skip = new Set<string>(rejectedIds);

  const params = {
    prop: "pageimages|coordinates|langlinks",
    piprop: "thumbnail|name",
    pithumbsize: "800",
    pilicense: "free",
    pilimit: "max",
    colimit: "max",
    lllang: "en",
    lllimit: "max",
  };
  const arabic = await pagesFor("ar.wikipedia.org", places.map((p) => p.title), params);
  // عنوان المقال الإنجليزي من رابط اللغة في المقال العربي
  const englishTitle = (title: string) => arabic.get(title)?.langlinks?.[0]?.title;
  const english = await pagesFor("en.wikipedia.org", places.flatMap((p) => englishTitle(p.title) ?? []), params);

  const usable = (page: Page | undefined, place: (typeof places)[number]) => {
    if (!page?.thumbnail || !page.pageimage || NOT_A_PHOTO.test(page.pageimage) || REJECTED.test(page.pageimage)) return;
    // مقال يحمل الاسم نفسه لمكان آخر
    const at = page.coordinates?.[0];
    if (at && kmBetween(place, at) > 30) return;
    return { url: page.thumbnail.source.split("?")[0], file: `File:${page.pageimage.replace(/_/g, " ")}` };
  };
  const picks = places.flatMap((place) => {
    const pick = !skip.has(place.id) && (usable(arabic.get(place.title), place) ?? usable(english.get(englishTitle(place.title) ?? ""), place));
    return pick ? [{ id: place.id, ...pick }] : [];
  });

  // الرخصة واسم المصور من كومنز، لأن عرضهما شرط
  const info = await pagesFor("commons.wikimedia.org", [...new Set(picks.map((p) => p.file))], { prop: "imageinfo", iiprop: "extmetadata", iiextmetadatafilter: "LicenseShortName|Artist" });
  let done = 0;
  for (const pick of picks) {
    const meta = info.get(pick.file)?.imageinfo?.[0]?.extmetadata;
    const licence = plain(meta?.LicenseShortName?.value);
    if (!/^(CC0|CC BY|CC-BY|Public domain|PD)/i.test(licence) || /NC|ND/.test(licence)) continue;
    await prisma.landmark.update({
      where: { id: pick.id },
      data: { imageUrl: pick.url, imageCredit: `${plain(meta?.Artist?.value).slice(0, 100) || "غير مذكور"} — ${licence} — ويكيميديا كومنز` },
    });
    done++;
  }
  console.log(`Done: ${done} updated, ${places.length - done} still without a photo`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
