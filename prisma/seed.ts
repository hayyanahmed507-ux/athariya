import "dotenv/config";
import { databaseAdapter } from "../src/lib/db-adapter";
import { PrismaClient } from "../src/generated/prisma/client";
import type { Role } from "../src/generated/prisma/enums";
import { hashPassword } from "../src/lib/password";
import { landmarks } from "./data/landmarks";
import media from "./data/place-media.json";
import { places } from "./data/places";
import wikidata from "./data/wikidata.json";

const prisma = new PrismaClient({
  adapter: databaseAdapter(),
});

// كلمات المرور تأتي من البيئة ولا تُكتب في الشيفرة
function requirePassword(name: string) {
  const value = process.env[name];
  if (!value || value.length < 8) {
    throw new Error(`${name} is missing or shorter than 8 characters (run: npm run setup)`);
  }
  return value;
}

// ينشئ الحساب إن لم يوجد. الحسابات الموجودة لا تُلمس (لا اسم ولا كلمة مرور)
async function ensureUser(email: string, name: string, role: Role, passwordVar: string) {
  if (await prisma.user.findUnique({ where: { email } })) return;
  await prisma.user.create({ data: { email, name, role, emailVerifiedAt: new Date(), password: await hashPassword(requirePassword(passwordVar)) } });
}

// صور ويكيميديا المحفوظة داخل المشروع، مع اسم المصور والرخصة
const photos = media as Record<string, { lat?: number; lng?: number; image?: string; credit?: string }>;
const ERA_CODE = { P: "PHARAONIC", G: "GRECO_ROMAN", C: "COPTIC", I: "ISLAMIC", T: "TRADITIONAL_CRAFT", M: "MODERN", N: "NATURE" } as const;
const RADIUS: Partial<Record<keyof typeof ERA_CODE, number>> = { N: 3000, T: 2000 };

async function main() {
  await ensureUser("admin@athariya.eg", "مشرف آثاريا", "ADMIN", "SEED_ADMIN_PASSWORD");
  await ensureUser("user@athariya.eg", "زائر تجريبي", "USER", "SEED_USER_PASSWORD");

  // عصران لما لا تتسع له العصور الخمسة
  for (const era of [
    { code: "MODERN", name: "العصر الحديث", period: "منذ 1805 م", blurb: "قصور وقناطر ومتاحف ومشروعات غيرت وجه البلاد.", art: "MODERN", sortOrder: 6 },
    { code: "NATURE", name: "طبيعة ومحميات", period: "منذ ملايين السنين", blurb: "صحارى وبحيرات وشعاب مرجانية وجبال.", art: "NATURE", sortOrder: 7 },
    { code: "JEWISH", name: "تراث يهودي", period: "منذ العصور القديمة", blurb: "معابد ومواقع من تاريخ اليهود في مصر.", art: "JEWISH", sortOrder: 8 },
  ]) {
    await prisma.era.upsert({ where: { code: era.code }, update: {}, create: era });
  }
  const art = new Map((await prisma.era.findMany()).map((e) => [e.code, e.art]));

  const regions = new Map((await prisma.governorate.findMany()).map((g) => [g.code, g.region]));
  const extra = places.map(([slug, governorate, era, latitude, longitude, , title, description, story]) => ({
    id: `lm-${slug}`,
    title,
    governorate,
    era: ERA_CODE[era],
    latitude: photos[`lm-${slug}`]?.lat ?? latitude,
    longitude: photos[`lm-${slug}`]?.lng ?? longitude,
    checkInRadiusM: RADIUS[era] ?? 1000,
    description,
    historicalStory: story,
    audioText: story,
  }));
  const all = [...landmarks, ...extra];
  for (const { id, ...landmark } of all) {
    const region = regions.get(landmark.governorate);
    if (!region) continue; // حذفها المشرف
    const data = {
      ...landmark,
      region,
      // صورة حقيقية إن وجدت، وإلا رسم العصر حتى تُرفع صورة من لوحة التحكم
      imageUrl: photos[id]?.image ?? `/images/landmarks/${(art.get(landmark.era) ?? "PHARAONIC").toLowerCase()}.svg`,
      imageCredit: photos[id]?.credit ?? null,
      status: "APPROVED" as const,
    };
    // لا نعدّل المعالم الموجودة حتى لا تضيع تعديلات المشرف (الصور والنصوص)
    await prisma.landmark.upsert({ where: { id }, update: {}, create: { id, ...data } });
    // الاستثناء الوحيد: معلم ما زال على الرسم المؤقت يأخذ الصورة الحقيقية
    if (photos[id]?.image) {
      await prisma.landmark.updateMany({
        where: { id, imageUrl: { startsWith: "/images/landmarks/" } },
        data: { imageUrl: photos[id].image, imageCredit: photos[id].credit },
      });
    }
  }

  // المعالم المكتوبة يدويًا: نصحح إحداثياتها المؤكدة ما دام المشرف لم يغيرها
  for (const [slug, , , latitude, longitude] of places) {
    const sure = photos[`lm-${slug}`];
    if (!sure?.lat || !sure.lng) continue;
    await prisma.landmark.updateMany({ where: { id: `lm-${slug}`, latitude, longitude }, data: { latitude: sure.lat, longitude: sure.lng } });
  }

  // المعالم المستوردة من ويكي بيانات: يُضاف الناقص فقط
  const have = new Set((await prisma.landmark.findMany({ select: { id: true } })).map((l) => l.id));
  const imported = (wikidata as { id: string; title: string; governorate: string; era: string; latitude: number; longitude: number; description: string; story: string; image?: string; credit?: string }[])
    .filter((w) => !have.has(w.id) && regions.has(w.governorate))
    .map(({ story, image, credit, ...w }) => ({
      ...w,
      region: regions.get(w.governorate)!,
      historicalStory: story,
      audioText: story,
      checkInRadiusM: w.era === "NATURE" ? 3000 : 1000,
      imageUrl: image ?? `/images/landmarks/${(art.get(w.era) ?? "PHARAONIC").toLowerCase()}.svg`,
      imageCredit: credit ?? null,
      status: "APPROVED" as const,
    }));
  await prisma.landmark.createMany({ data: imported });
  console.log(`Imported ${imported.length} places from Wikidata`);

  // ثلاثة أختام تجريبية للزائر التجريبي، معلّمة بأنها دون تحقق موقع
  const demo = await prisma.user.findUniqueOrThrow({ where: { email: "user@athariya.eg" } });
  for (const landmarkId of ["lm-muizz-street", "lm-dendera-temple", "lm-siwa-oasis"]) {
    if (!(await prisma.landmark.findUnique({ where: { id: landmarkId } }))) continue;
    await prisma.stamp.upsert({
      where: { userId_landmarkId: { userId: demo.id, landmarkId } },
      update: {},
      create: { userId: demo.id, landmarkId, verifiedByGps: false },
    });
  }

  console.log(`Seeded 2 accounts, ${all.length} landmarks and demo stamps`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
