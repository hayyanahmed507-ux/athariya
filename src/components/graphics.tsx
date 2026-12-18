// رسوم خطية أصلية للسجل. pathLength=1 يسمح برسمها تدريجيًا بـ CSS.

// أسماء الرسوم كما تظهر في لوحة التحكم
export const ERA_ART = {
  PHARAONIC: "هرم",
  GRECO_ROMAN: "معبد بأعمدة",
  COPTIC: "كنيسة",
  ISLAMIC: "مسجد",
  TRADITIONAL_CRAFT: "إناء فخار",
  MODERN: "قصر بقبة",
  NATURE: "جبل ونخلة",
  JEWISH: "شمعدان",
};

export const GLYPHS: Record<string, string[]> = {
  PHARAONIC: ["M6 52L32 12l26 40z", "M32 12l8 40", "M2 52h60"],
  GRECO_ROMAN: ["M8 20L32 8l24 12z", "M14 24v26M26 24v26M38 24v26M50 24v26", "M6 54h52"],
  COPTIC: ["M32 6v14M26 11h12", "M14 54V32q18-24 36 0v22", "M26 54V42q6-9 12 0v12", "M6 54h52"],
  ISLAMIC: ["M16 54V34q-2-16 16-24 18 8 16 24v20", "M32 10V4", "M54 54V16l3-6 3 6v38", "M4 54h56"],
  TRADITIONAL_CRAFT: ["M22 12h20M25 12v8Q10 28 12 40q2 14 20 14t20-14q2-12-13-20v-8", "M14 36l6 6 6-6 6 6 6-6 6 6 6-6"],
  MODERN: ["M20 24q0-14 12-17 12 3 12 17M32 7V2", "M10 54V24h44v30M6 54h52", "M27 54V40q5-6 10 0v14M17 32v8M47 32v8"],
  NATURE: ["M4 44l18-24 12 15 7-8 17 17", "M50 44V20M50 20q-8-8-14 0M50 20q8-8 13 1M50 20q-2-10-11-11M50 20q4-10 12-9", "M5 52q7-6 13 0t13 0t13 0t13 0"],
  JEWISH: ["M32 12v40M20 54h24", "M12 16v10q0 13 20 13t20-13V16M22 16v10q0 6 10 6t10-6V16"],
};

export function EraGlyph({ era, className = "size-14" }: { era: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 60" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {(GLYPHS[era] ?? GLYPHS.PHARAONIC).map((d) => <path key={d} className="ink" pathLength={1} d={d} />)}
    </svg>
  );
}

// ختم دائري يدور دورة واحدة عند الظهور
export function Seal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 140" className={`seal ${className ?? ""}`} aria-hidden="true">
      <circle cx="70" cy="70" r="68" fill="#fcf7ee" stroke="#b04a2a" strokeWidth="3" />
      <circle cx="70" cy="70" r="61" fill="none" stroke="#b04a2a" strokeWidth="1" />
      <circle cx="70" cy="70" r="40" fill="none" stroke="#b04a2a" strokeWidth="1" strokeDasharray="3 3" />
      <path id="seal-ring" d="M70 20a50 50 0 1 1-0.1 0" fill="none" />
      <text fontSize="12.5" fontWeight="700" fill="#b04a2a">
        <textPath href="#seal-ring" startOffset="50%" textAnchor="middle">آثاريا ✦ تراث مصر الحي ✦ من الدلتا إلى النوبة ✦</textPath>
      </text>
      <path d="M46 84l24-34 24 34z" fill="#b04a2a" />
      <path d="M44 93q6.500-5 13 0t13 0t13 0t13 0" fill="none" stroke="#b04a2a" strokeWidth="3" />
    </svg>
  );
}

// شريط أسماء متحرك يتوقف عند مرور المؤشر. النسخة الثانية للوصل المستمر فقط.
export function Ticker({ items }: { items: string[] }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((t) => (
        <li key={t} className="flex items-center gap-8 pe-8 font-display text-2xl font-bold whitespace-nowrap">
          {t}
          <span className="size-2 rotate-45 bg-gold" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="ticker on-nile flex items-center border-y border-nile-deep bg-nile py-3 text-white">
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="ticker-track flex w-max">
          {row(false)}
          {row(true)}
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  {
    title: "اقرأ واسمع",
    text: "افتح أي معلم واقرأ حكايته أو استمع إليها بصوت عربي.",
    art: ["M10 22q22-10 40 4 18-14 40-4v50q-22-8-40 6-18-14-40-6z", "M50 26v52", "M20 36q10-3 20 2M20 48q10-3 20 2M20 60q10-3 20 2", "M60 38q10-5 20-2M60 50q10-5 20-2"],
  },
  {
    title: "زُر المكان",
    text: "اذهب إلى الموقع، ونتأكد من قربك منه بخاصية تحديد المكان.",
    art: ["M50 84Q24 54 24 36a26 26 0 0 1 52 0q0 18-26 48z", "M50 25a11 11 0 1 1-0.100 0", "M14 90q9-6 18 0t18 0t18 0t18 0"],
  },
  {
    title: "اختم جوازك",
    text: "كل زيارة ختم جديد في جواز سفرك، وترتقي رتبتك كمستكشف.",
    art: ["M38 14h24l-5 30h-14z", "M26 44h48v18H26z", "M20 72h60", "M30 86h8m8 0h8m8 0h8"],
  },
];

// رحلة الزائر في ثلاث محطات مرسومة
export function Journey() {
  return (
    <ol className="journey mt-8 grid gap-8 md:grid-cols-3">
      {STEPS.map((s, i) => (
        <li key={s.title} className="panel lift relative p-6 pt-8">
          <span className="absolute -top-4 start-5 grid size-9 place-items-center bg-nile font-bold text-white">{i + 1}</span>
          <svg viewBox="0 0 100 100" className="mx-auto size-28 text-clay" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {s.art.map((d) => <path key={d} className="ink" pathLength={1} d={d} />)}
          </svg>
          <h3 className="mt-3 text-center text-2xl font-bold">{s.title}</h3>
          <p className="mt-1 text-center text-muted">{s.text}</p>
        </li>
      ))}
    </ol>
  );
}

// فاصل: موج يجري وفلوكة صغيرة
export function RiverDivider() {
  return (
    <svg className="river mt-20 block h-12 w-full text-nile" aria-hidden="true">
      <defs>
        <pattern id="ripple" width="60" height="16" patternUnits="userSpaceOnUse">
          <path d="M0 8q15-9 30 0t30 0" fill="none" stroke="currentColor" strokeWidth="1.500" />
        </pattern>
      </defs>
      <g className="river-flow">
        <rect x="-60" y="18" width="110%" height="16" fill="url(#ripple)" />
        <rect x="-30" y="30" width="110%" height="16" fill="url(#ripple)" opacity=".45" />
      </g>
      <svg x="50%" overflow="visible">
        <path d="M-22 22h44l-8 8h-28z" fill="#0f4c5c" />
        <path d="M0 22V0l18 19zM-3 4v16h-15z" fill="#e0a63a" />
      </svg>
    </svg>
  );
}
