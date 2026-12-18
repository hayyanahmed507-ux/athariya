import { GLYPHS } from "./graphics";

// رسوم داخل الوسام على شبكة 64×60
const MOTIFS: Record<string, string[]> = {
  step: ["M14 52h36", "M32 8v34", "M32 10l18 8-18 9"],
  compass: ["M32 6l7 20 19 6-19 6-7 18-7-18-19-6 19-6z"],
  shield: ["M32 6l20 8v16q-2 18-20 26Q14 48 12 30V14z", "M22 30l8 8 13-15"],
  pin: ["M32 56Q14 36 14 24a18 18 0 0 1 36 0q0 12-18 32z", "M32 17a7 7 0 1 1-0.1 0"],
  region: ["M6 40l16-24 10 14 8-10 18 20", "M6 50q7-5 13 0t13 0t13 0t13 0"],
  book: ["M8 14q12-6 24 3 12-9 24-3v36q-12-5-24 3-12-8-24-3z", "M32 17v36"],
};

// أسماء الرسوم في لوحة التحكم
export const MOTIF_NAMES = {
  step: "علم", compass: "نجمة", shield: "درع", pin: "دبوس موقع", region: "جبال", book: "كتاب",
  PHARAONIC: "هرم", GRECO_ROMAN: "معبد", COPTIC: "كنيسة", ISLAMIC: "مسجد", TRADITIONAL_CRAFT: "إناء فخار",
  MODERN: "مبنى حديث", NATURE: "طبيعة", JEWISH: "كنيس",
};

// وسام معدني مسطح: ملون عند الفوز ورمادي منقط قبله
export function Medal({ motif, earned, className = "size-24" }: { motif: string; earned: boolean; className?: string }) {
  const art = MOTIFS[motif] ?? GLYPHS[motif] ?? MOTIFS.book;
  const ink = earned ? "#082f3a" : "#8b8068";
  return (
    <svg viewBox="0 0 100 116" className={className} aria-hidden="true">
      <path d="M30 70l-12 42 16-8 10 12 8-40zM70 70l12 42-16-8-10 12-8-40z" fill={earned ? "#b04a2a" : "#d8d0bc"} />
      <path
        d={`M50 2${Array.from({ length: 24 }, (_, i) => {
          const a = ((i + 1) * Math.PI) / 12;
          const m = a - Math.PI / 24;
          const at = (r: number, t: number) => `${(50 + r * Math.sin(t)).toFixed(1)} ${(50 - r * Math.cos(t)).toFixed(1)}`;
          return `Q${at(52, m)} ${at(48, a)}`;
        }).join("")}Z`}
        fill={earned ? "#e0a63a" : "#ece5d3"}
        stroke={ink}
        strokeWidth="1.5"
        strokeDasharray={earned ? undefined : "4 3"}
      />
      <circle cx="50" cy="50" r="37" fill={earned ? "#fffdf8" : "#f6f1e5"} stroke={ink} strokeWidth="1.5" />
      <g transform="translate(21.2 23) scale(0.9)" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {art.map((d) => <path key={d} d={d} />)}
      </g>
    </svg>
  );
}
