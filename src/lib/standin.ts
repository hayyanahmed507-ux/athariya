// معلم بلا صورة خاصة يأخذ صورة من نوعه نفسه (مسجد لمسجد، ومقبرة لمقبرة)،
// موسومة بأنها تعبيرية. الصور مختارة باليد في standins.json، ولا تُحفظ في قاعدة
// البيانات، فأي صورة حقيقية تُرفع لاحقًا تحل محلها مباشرة.
import library from "./standins.json";

interface Pictured {
  id: string;
  title: string;
  era: string;
  imageUrl: string;
  imageCredit: string | null;
}

type Kind = keyof typeof library;

// الترتيب مهم: الأخص قبل الأعم
const BY_TITLE: [RegExp, Kind][] = [
  [/تطريز|التلي/, "embroidery"],
  [/فخار|القلل|خزف/, "pottery"],
  [/نسيج|سجاد|فركة|كليم/, "weaving"],
  [/متحف/, "museum"],
  [/مكتبة/, "library"],
  [/كنيس(?!ة)/, "synagogue"],
  [/كنيسة/, "church"],
  [/^دير/, "monastery"],
  [/مسجد|الجامع|خانقاه|^قبة|مدرسة/, "mosque"],
  [/سبيل|حمام|تكية|^منزل|^مقعد/, "sabil"],
  [/هرم/, "pyramid"],
  [/مقبرة|المقبرة|مقابر|مصطبة|جبانة/, "tomb"],
  [/معبد/, "temple"],
  [/قصر|استراحة/, "palace"],
  [/حصن|طابية|قلعة/, "fort"],
  [/حديقة|الحديقة/, "garden"],
  [/كهف/, "cave"],
  [/جبل|تكوين/, "mountain"],
  [/جزير/, "island"],
  [/فنار/, "lighthouse"],
  [/محمية|مستنقع|بحيرة|شرم/, "water"],
];

const BY_ERA: Record<string, Kind> = {
  PHARAONIC: "ruins",
  GRECO_ROMAN: "ruins",
  COPTIC: "monastery",
  ISLAMIC: "mosque",
  MODERN: "town",
  NATURE: "desert",
  JEWISH: "synagogue",
  TRADITIONAL_CRAFT: "craft",
};

export const kindOf = (title: string, era: string): Kind =>
  BY_TITLE.find(([pattern]) => pattern.test(title))?.[1] ?? BY_ERA[era] ?? "town";

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const missing = (l: Pictured) => !l.imageUrl || l.imageUrl.startsWith("/images/landmarks/");

export function addStandIns<T extends Pictured>(list: T[]): (T & { standInFrom?: string })[] {
  return list.map((l) => {
    if (!missing(l)) return l;
    const pool = library[kindOf(l.title, l.era)];
    const pick = pool[hash(l.id) % pool.length];
    return pick ? { ...l, imageUrl: pick.src, imageCredit: pick.credit, standInFrom: pick.shows } : l;
  });
}
