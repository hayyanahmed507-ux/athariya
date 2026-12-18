"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

// شعار لكل عصر، مرسوم على شبكة 100×100
const EMBLEMS: Record<string, ReactNode> = {
  // هرم وقرص الشمس
  PHARAONIC: (
    <>
      <circle cx="68" cy="28" r="12" />
      <path d="M8 80L42 30l34 50z" />
      <path d="M42 30l8 50M20 62h46M4 88h92" />
    </>
  ),
  // صليب قبطي داخل دائرة
  COPTIC: (
    <>
      <circle cx="50" cy="50" r="40" />
      <path d="M50 18v64M18 50h64M40 24h20M40 76h20M24 40v20M76 40v20" />
      <circle cx="50" cy="50" r="9" />
    </>
  ),
  // نجمة ثمانية داخل عقد
  ISLAMIC: (
    <>
      <path d="M18 92V50Q14 24 50 8q36 16 32 42v42M10 92h80" />
      <path d="M36 42h28v28H36zM50 36l20 20-20 20-20-20z" />
    </>
  ),
  // إناء فخار مزخرف
  TRADITIONAL_CRAFT: (
    <>
      <path d="M34 14h32M38 14v12Q16 40 20 62q4 28 30 28t30-28q4-22-18-36V14" />
      <path d="M22 54l9 9 10-9 9 9 9-9 10 9 9-9M26 74h48" />
    </>
  ),
  // معبد بأعمدة
  GRECO_ROMAN: (
    <>
      <path d="M12 34L50 10l38 24zM10 90h80M16 80h68" />
      <path d="M24 40v36M41 40v36M59 40v36M76 40v36" />
    </>
  ),
  // قصر بقبة
  MODERN: (
    <>
      <path d="M32 44q0-24 18-28 18 4 18 28M50 16V6" />
      <path d="M12 90V44h76v46M6 90h88M42 90V68q8-10 16 0v22M22 56v14M78 56v14" />
    </>
  ),
  // جبل ونخلة وماء
  NATURE: (
    <>
      <path d="M6 70l28-38 18 24 10-12 24 26" />
      <path d="M76 70V34M76 34q-12-12-22 0M76 34q12-12 20 2M76 34q-4-16-16-18M76 34q6-16 18-14" />
      <path d="M8 82q10-8 21 0t21 0t21 0t21 0" />
    </>
  ),
  // شمعدان
  JEWISH: (
    <>
      <path d="M50 20v68M30 90h40M20 24v18q0 20 30 20t30-20V24M35 24v16q0 10 15 10t15-10V24" />
    </>
  ),
};

// صورة المعلم، وإن لم توجد أو تعذّر تحميلها ظهرت بطاقة تراثية باسمه ومحافظته وشعار عصره
export function LandmarkImage({
  src,
  title,
  governorate,
  era,
  width,
  height,
  alt = "",
  className = "",
  preload,
  standIn,
}: {
  src: string | null;
  title: string;
  governorate: string;
  era: string;
  width: number;
  height: number;
  alt?: string;
  className?: string;
  preload?: boolean;
  standIn?: boolean;
}) {
  const [failed, setFailed] = useState<string>();
  const missing = !src || src.startsWith("/images/landmarks/");

  if (missing || failed === src) {
    const small = width <= 200;
    // لكل معلم زاوية نقش ولون مختلفان قليلًا، فلا تتشابه البطاقات المولَّدة
    const h = [...title].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
    const angle = (h % 6) * 30 + 15;
    const tone = h % 3 === 0 ? "bg-nile-deep" : "bg-nile";
    return (
      <span
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        style={{ backgroundImage: `repeating-linear-gradient(${angle}deg, transparent 0 14px, rgb(196 154 60 / 0.09) 14px 15px)` }}
        className={`@container relative flex flex-col items-center justify-center gap-[3cqw] overflow-hidden ${tone} p-[5cqw] text-center text-parchment ${className}`}
      >
        <span className="pointer-events-none absolute inset-[3cqw] border border-gold/60" />
        <svg viewBox="0 0 100 100" className={`shrink-0 text-gold ${small ? "size-3/5" : "size-[30cqw]"}`} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          {EMBLEMS[era] ?? EMBLEMS.PHARAONIC}
        </svg>
        {!small && (
          <>
            <span className="line-clamp-2 max-w-full shrink-0 font-display text-[length:8.5cqw] leading-snug font-bold">{title}</span>
            <span className="shrink-0 border border-gold px-[3cqw] text-[length:max(0.75rem,3.2cqw)] font-semibold text-gold">{governorate}</span>
          </>
        )}
      </span>
    );
  }

  // ويكيميديا تقدم مقاسات قياسية، فنطلب الأصغر للبطاقات والمصغرات
  const sized = width <= 800 ? src.replace("/960px-", width <= 200 ? "/330px-" : "/500px-") : src;

  const image = (
    <Image
      // يلتقط الصورة التي فشلت قبل أن يبدأ React
      ref={(img) => {
        if (!img) return;
        if (!img.complete) img.dataset.fade = "wait";
        else if (img.naturalWidth === 0 && img.src) setFailed(src);
      }}
      // ما وصل قبل React يبقى ظاهرًا، وما يصل بعده يظهر تدريجيًا
      onLoad={(e) => {
        if (e.currentTarget.dataset.fade === "wait") e.currentTarget.dataset.fade = "in";
      }}
      loading={preload ? undefined : "lazy"}
      src={sized}
      alt={alt}
      width={width}
      height={height}
      unoptimized
      preload={preload}
      className={className}
      onError={() => setFailed(src)}
    />
  );
  if (!standIn) return image;

  return (
    <span className="relative block size-full">
      {image}
      <span className={`absolute start-0 bottom-0 bg-nile-deep font-semibold text-parchment ${width <= 200 ? "px-1 text-[0.625rem]" : "px-2 py-1 text-xs"}`}>
        {width <= 200 ? "تعبيرية" : "صورة تعبيرية"}
      </span>
    </span>
  );
}
