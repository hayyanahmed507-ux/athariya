"use client";

import { LocateFixed, SlidersHorizontal, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Region } from "@/generated/prisma/enums";
import { distanceMeters } from "@/lib/geo";
import { num, REGION_CENTER, REGION_LABEL } from "@/lib/labels";
import { LandmarkCard, type CardData } from "./landmark-card";
import type { Focus } from "./explore-map";

const PAGE = 24;

// Leaflet يحتاج window فلا يُحمّل على الخادم
const ExploreMap = dynamic(() => import("./explore-map"), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center bg-sand">جارٍ تحميل الخريطة…</p>,
});

export type ExploreItem = CardData & { region: Region; latitude: number; longitude: number };

const pick = <T extends string>(value: string | null, all: Record<string, T>) =>
  value && Object.hasOwn(all, value) ? (value as T) : undefined;

// بحث متسامح مع أشكال الهمزة والتاء المربوطة والتشكيل
const normalize = (s: string) =>
  s.replace(/[ً-ْ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();

export function Explorer({
  items,
  governorates,
  eras,
}: {
  items: ExploreItem[];
  governorates: { code: string; name: string; latitude: number; longitude: number }[];
  eras: { code: string; name: string }[];
}) {
  // الفلاتر محفوظة في الرابط لتمكن مشاركته
  const params = useSearchParams();
  const chosen = governorates.find((g) => g.code === params.get("governorate"));
  const governorate = chosen?.code;
  const region = pick(params.get("region"), Region);
  const era = eras.find((e) => e.code === params.get("era"))?.code;
  const q = (params.get("q") ?? "").slice(0, 60);

  // عدد البطاقات المعروضة، يعود للبداية عند تغيير الفلاتر
  const filterKey = [governorate, region, era, q].join("|");
  const [more, setMore] = useState({ key: filterKey, count: PAGE });
  const limit = more.key === filterKey ? more.count : PAGE;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [me, setMe] = useState<{ lat: number; lng: number }>();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string>();

  // النص يظهر فورًا، والتصفية بعد توقف الكتابة قليلًا
  const [draft, setDraft] = useState({ q, text: q });
  // إذا تغير البحث في الرابط (مسح الفلاتر أو زر الرجوع) يتبعه الحقل
  if (draft.q !== q) setDraft({ q, text: q });
  const { text } = draft;
  useEffect(() => {
    if (text === q) return;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(window.location.search);
      if (text) next.set("q", text);
      else next.delete("q");
      window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
    }, 220);
    return () => clearTimeout(timer);
  }, [text, q]);

  // يُجهَّز نص البحث مرة واحدة لا مع كل حرف
  const haystack = useMemo(
    () => new Map(items.map((l) => [l.id, normalize(`${l.title} ${l.description} ${l.governorateRef.name} ${l.eraRef.name}`)])),
    [items],
  );

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    // المحافظة والإقليم لا يجتمعان حتى لا تظهر نتيجة فارغة متناقضة
    if (value && key === "governorate") next.delete("region");
    if (value && key === "region") next.delete("governorate");
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  }

  // "الأقرب إليّ": يرتب المعالم حسب المسافة
  function handleNearMe() {
    setLocationError(undefined);
    if (me) return setMe(undefined);
    if (!navigator.geolocation) return setLocationError("متصفحك لا يدعم تحديد الموقع.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setMe({ lat: coords.latitude, lng: coords.longitude });
        setLocating(false);
      },
      () => {
        setLocationError("تعذّر تحديد موقعك. اسمح بالوصول للموقع ثم أعد المحاولة.");
        setLocating(false);
      },
      { timeout: 10_000 },
    );
  }

  const shown = useMemo(() => {
    const needle = normalize(q);
    const filtered = items
      .filter(
        (l) =>
          (!governorate || l.governorate === governorate) &&
          (!region || l.region === region) &&
          (!era || l.era === era) &&
          haystack.get(l.id)!.includes(needle),
      )
      .map((l) => ({
        ...l,
        distance: me ? distanceMeters(me.lat, me.lng, l.latitude, l.longitude) : undefined,
      }));
    return me ? filtered.sort((a, b) => a.distance! - b.distance!) : filtered;
  }, [items, haystack, governorate, region, era, q, me]);

  // المنطقة التي تطير إليها الخريطة
  const focus: Focus = useMemo(() => {
    const points = shown.map((l) => [l.latitude, l.longitude] as [number, number]);
    if (!governorate && !region && !era && !q) return { kind: "home" };
    if (points.length) return { kind: "bounds", points };
    if (chosen) return { kind: "point", center: [chosen.latitude, chosen.longitude], zoom: 9 };
    if (region) return { kind: "point", center: REGION_CENTER[region], zoom: 7 };
    return { kind: "home" };
  }, [shown, chosen, governorate, region, era, q]);

  const select = (key: string, label: string, value: string | undefined, all: string, options: [string, string][]) => (
    <label className="field sm:flex-1 sm:basis-44">
      {label}
      <select className="input" value={value ?? ""} onChange={(e) => setFilter(key, e.target.value)}>
        <option value="">{all}</option>
        {options.map(([v, text]) => (
          <option key={v} value={v}>{text}</option>
        ))}
      </select>
    </label>
  );

  const count = (key: string) => items.filter((l) => l.governorate === key).length;

  return (
    <div className="wrap mt-8">
      <div className="section-head"><h1 className="text-4xl font-bold">استكشف تراث مصر</h1><p className="text-muted">ابحث أو صفِّ المعالم، والخريطة تنتقل معك.</p></div>

      <div className="panel mt-4 flex flex-wrap items-end gap-3 p-4">
        <label className="field basis-full sm:basis-64 sm:grow">
          ابحث في آثاريا
          <input type="search" name="q" autoComplete="off" className="input" value={text} maxLength={60} placeholder="فخار، معبد، واحة…" onChange={(e) => setDraft({ q, text: e.target.value })} />
        </label>
        <button type="button" onClick={handleNearMe} disabled={locating} aria-pressed={Boolean(me)} className="btn btn-outline">
          <LocateFixed size={18} aria-hidden="true" />
          {locating ? "جارٍ التحديد…" : me ? "إلغاء الترتيب" : "الأقرب إليّ"}
        </button>
        {(governorate || region || era || q) && (
          <button type="button" className="btn btn-outline" onClick={() => window.history.replaceState(null, "", window.location.pathname)}>
            <X size={18} aria-hidden="true" /> مسح الفلاتر
          </button>
        )}
        <button type="button" className="btn btn-outline sm:hidden" aria-expanded={filtersOpen} aria-controls="filters" onClick={() => setFiltersOpen(!filtersOpen)}>
          <SlidersHorizontal size={18} aria-hidden="true" /> تصفية{(governorate || region || era) && ` (${num([governorate, region, era].filter(Boolean).length)})`}
        </button>
        <div id="filters" className={`contents max-sm:basis-full ${filtersOpen ? "max-sm:flex max-sm:flex-col max-sm:gap-3" : "max-sm:hidden"}`}>
        {select("governorate", "المحافظة", governorate, "كل المحافظات",
          governorates.map((g) => [g.code, `${g.name} (${num(count(g.code))})`]))}
        {select("region", "الإقليم", region, "كل الأقاليم", Object.entries(REGION_LABEL))}
        {/* العصور أزرار ظاهرة: ضغطة واحدة تصفّي */}
        <div role="group" aria-label="العصر أو الحرفة" className="flex basis-full flex-wrap gap-2">
          {[{ code: "", name: "كل العصور" }, ...eras].map((e) => {
            const on = (era ?? "") === e.code;
            return (
              <motion.button
                key={e.code}
                type="button"
                aria-pressed={on}
                className="pill"
                onClick={() => setFilter("era", e.code)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", stiffness: 500, damping: 22 }}
              >
                {e.name}
              </motion.button>
            );
          })}
        </div>
        </div>
      </div>
      <p role="alert" className="mt-2 text-danger empty:hidden">{locationError}</p>

      {/* العدد ورابط القائمة فوق الخريطة حتى لا تضيع النتائج تحتها */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className="font-bold">
          {shown.length ? `النتائج: ${num(shown.length)}` : "لا توجد معالم بهذه الفلاتر. امسح الفلاتر لترى الكل."}
        </p>
        {shown.length > 0 && <a href="#results" className="link-draw py-2 font-semibold text-bronze">اعرضها كقائمة</a>}
      </div>

      {/* isolate يبقي طبقات الخريطة تحت باقي عناصر الصفحة */}
      <div className="plate isolate mx-auto mt-6 aspect-square w-full max-w-[min(100%,46rem)]">
        <ExploreMap items={shown} focus={focus} me={me} />
      </div>

      <ul id="results" className="mt-4 scroll-mt-28 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {shown.slice(0, limit).map((l, i) => (
            <motion.li
              key={l.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              // كل بطاقة تُكشف وحدها، والتأخير بحسب العمود فلا يتراكم مع طول القائمة
              whileInView={{ opacity: 1, y: 0, transition: { delay: (i % 3) * 0.05 } }}
              viewport={{ once: true, amount: 0.15 }}
              exit={{ opacity: 0, scale: 0.92 }}
            >
              <LandmarkCard landmark={l} distance={l.distance} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {shown.length > limit && (
        <button type="button" className="btn btn-outline mx-auto mt-8 flex" onClick={() => setMore({ key: filterKey, count: limit + PAGE })}>
          اعرض المزيد ({num(shown.length - limit)})
        </button>
      )}
    </div>
  );
}
