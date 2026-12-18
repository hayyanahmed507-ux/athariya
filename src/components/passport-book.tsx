"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { num } from "@/lib/labels";
import { Avatar } from "./avatar";
import { Emblem } from "./emblem";
import { Medal } from "./medal";

export interface BookData {
  holder: string;
  number: string;
  issued: string;
  rank: string;
  photo: string | null;
  badges: { id: string; title: string; how: string; motif: string; have: number; need: number; earned: string | null }[];
  stamps: { id: string; title: string; place: string; date: string; verified: boolean; href: string | null }[];
}

const WIDE = "(min-width: 64rem)";
const MotionLink = motion.create(Link);
// ارتداد زنبركي خفيف للختم عند المرور والضغط
const press = { whileHover: { scale: 1.06 }, whileTap: { scale: 0.94 }, transition: { type: "spring", stiffness: 400, damping: 17 } } as const;
function useSpread() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => (window.matchMedia(WIDE).matches ? 2 : 1),
    () => 1,
  );
}

const chunk = <T,>(list: T[], size: number) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

// زمن قلب الورقة ومنحناه: تبدأ ببطء، تعبر الكعب بسرعة، ثم تحط برفق
const FLIP = { duration: 0.75, ease: [0.45, 0.05, 0.25, 1] } as const;

// ظل يشتد على وجه الورقة كلما وقفت عموديًا
function Shade({ from, to }: { from: number; to: number }) {
  return <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-nile-deep" initial={{ opacity: from }} animate={{ opacity: to }} transition={FLIP} />;
}

type Section = "data" | "badges" | "stamps";
const SECTIONS: [Section, string][] = [["data", "بياناتي"], ["badges", "الأوسمة"], ["stamps", "الأختام"]];

// دفتر جواز السفر: صفحتان على الشاشة العريضة وصفحة على الهاتف
export function PassportBook({ data }: { data: BookData }) {
  const spread = useSpread();
  const [page, setPage] = useState(0);
  // الورقة الجاري قلبها: من أي صفحة إلى أي صفحة
  const [turning, setTurning] = useState<{ from: number; to: number; spread: number }>();
  const reduced = useReducedMotion();
  const earned = data.badges.filter((b) => b.earned).length;

  const pages: { section: Section; title: string; body: React.ReactNode }[] = [
    {
      section: "data",
      title: "بيانات الرحّالة",
      body: (
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-4">
            <Avatar name={data.holder} url={data.photo} size={112} />
            <Emblem size={64} />
          </div>
          <dl className="facts mt-5">
            {[
              ["الاسم", data.holder],
              ["رقم الجواز", data.number],
              ["تاريخ الإصدار", data.issued],
              ["الرتبة", data.rank],
              ["الأختام", num(data.stamps.length)],
              ["الأوسمة", `${num(earned)} من ${num(data.badges.length)}`],
            ].map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-auto pt-4 font-mono text-xs break-all text-muted" dir="ltr" aria-hidden="true">
            P&lt;EGY&lt;SEGEL&lt;EL&lt;NILE&lt;&lt;{data.number}&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
          </p>
        </div>
      ),
    },
    {
      section: "data",
      title: "كيف تملأ جوازك",
      body: (
        <ol className="grid gap-4">
          {[
            "اختر مكانًا من الخريطة واقرأ حكايته.",
            "اذهب إليه، ثم اضغط «احصل على ختم الزيارة».",
            "يُطبع الختم في صفحات الأختام.",
            "عند اكتمال شرط أي وسام يُضاف إلى صفحات الأوسمة.",
          ].map((t, i) => (
            <li key={t} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center bg-nile font-bold text-white">{num(i + 1)}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
      ),
    },
    ...chunk(data.badges, 4).map((group, i) => ({
      section: "badges" as const,
      // العنوان مرة واحدة في أول صفحات الأوسمة
      title: i === 0 ? "الأوسمة" : "",
      body: (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5">
          {group.map((b) => (
            <li key={b.id} className="flex flex-col items-center text-center">
              <Medal motif={b.motif} earned={Boolean(b.earned)} className="h-24 w-20" />
              <strong className="mt-1 text-nile">{b.title}</strong>
              <span className="text-xs leading-relaxed text-muted">{b.how}</span>
              {b.earned ? (
                <span className="tag mt-1 !border-clay !text-clay">نلته في {b.earned}</span>
              ) : (
                <span className="mt-1 flex w-full items-center gap-2 text-xs">
                  <progress className="bar h-2 flex-1" max={b.need} value={b.have} aria-label={`التقدم نحو ${b.title}`} />
                  <span className="tabular-nums">{num(b.have)}/{num(b.need)}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      ),
    })),
    // صفحة أختام فارغة واحدة على الأقل
    ...(data.stamps.length ? chunk(data.stamps, 6) : [[]]).map((group, i) => ({
      section: "stamps" as const,
      title: `الأختام ${num(i + 1)}`,
      body: group.length ? (
        <ul className="grid grid-cols-2 gap-4">
          {group.map((s, k) => {
            const face = (
              <span
                className="grid aspect-square place-content-center justify-items-center gap-0.5 rounded-full border-4 border-double border-clay p-3 text-center text-clay"
                style={{ rotate: `${((k * 7 + i * 3) % 13) - 6}deg` }}
              >
                <strong className="line-clamp-2 text-sm">{s.title}</strong>
                <span className="text-xs font-bold">{s.place}</span>
                <span className="text-[0.7rem]">{s.date}</span>
                {!s.verified && <span className="text-[0.7rem]">ختم تجريبي</span>}
              </span>
            );
            return (
              <li key={s.id} className="mx-auto w-full max-w-40">
                {s.href ? (
                  <MotionLink href={s.href} className="block rounded-full" {...press}>{face}</MotionLink>
                ) : (
                  <motion.div whileHover={press.whileHover} transition={press.transition}>{face}</motion.div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="grid h-full place-content-center justify-items-center gap-4 text-center">
          <span className="grid size-36 place-items-center rounded-full border-4 border-dashed border-line text-muted">ختمك الأول</span>
          <p>صفحات أختامك فارغة. اختر مكانًا وابدأ رحلتك.</p>
          <Link href="/explore" className="btn btn-primary">افتح الخريطة</Link>
        </div>
      ),
    })),
  ];

  // صفحة ختامية حتى لا يبقى نصف الدفتر فارغًا
  if (pages.length % 2) {
    pages.push({
      section: "stamps",
      title: "صفحة الختام",
      body: (
        <div className="grid h-full place-content-center justify-items-center gap-4 text-center">
          <Emblem size={96} />
          <p className="max-w-xs font-display text-2xl text-nile">كل مكان تزوره صفحة جديدة في ذاكرة مصر.</p>
          <Link href="/explore" className="btn btn-outline">اختر وجهتك القادمة</Link>
        </div>
      ),
    });
  }

  // أول الصفحتين المعروضتين
  const first = Math.min(page, pages.length - 1) - (Math.min(page, pages.length - 1) % spread);
  // إذا تغير عرض الشاشة أثناء القلب نهمل الورقة المعلقة
  const turn = turning?.spread === spread && turning.from === first ? turning : undefined;
  const target = turn?.to ?? first;
  const go = (to: number) => {
    if (turn) return;
    const clamped = Math.max(0, Math.min(to, pages.length - 1));
    const next = clamped - (clamped % spread);
    if (next === first) return;
    // من طلب تقليل الحركة تتبدل له الصفحة مباشرة
    if (reduced) return setPage(next);
    setTurning({ from: first, to: next, spread });
  };
  const land = () => {
    if (!turn) return;
    setPage(turn.to);
    setTurning(undefined);
  };
  const current = pages[target].section;

  // وجه صفحة. side: أين الكعب منها
  const face = (index: number, side: "start" | "end") => (
    <article className={`leaf leaf-${side} flex h-full min-h-[34rem] min-w-0 flex-col p-4 sm:p-7`}>
      <h2 className="flex items-baseline justify-between border-b-4 border-double border-nile pb-1 text-2xl font-bold">
        {/* المسافة تحفظ ارتفاع السطر حتى تتساوى الصفحتان */}
        {pages[index].title || <span aria-hidden="true">&nbsp;</span>}
        <span className="font-sans text-sm font-normal text-muted">{num(index + 1)}</span>
      </h2>
      <div className="mt-5 flex-1">{pages[index].body}</div>
    </article>
  );
  // الصفحة المفردة كعبها على اليمين. في الصفحتين: اليمنى أولًا ثم اليسرى
  const sideOf = (slot: number): "start" | "end" => (spread === 2 && slot === 0 ? "start" : "end");

  const forward = turn ? turn.to > turn.from : true;
  // ما يظهر تحت الورقة المقلوبة
  const under = !turn
    ? pages.slice(first, first + spread).map((_, i) => first + i)
    : spread === 1
      ? [forward ? turn.to : turn.from]
      : forward
        ? [turn.from, turn.to + 1]
        : [turn.to, turn.from + 1];

  // الورقة المقلوبة: وجهها وظهرها وموضع كعبها
  const sheet = turn && (
    spread === 1
      ? {
          front: forward ? turn.from : turn.to,
          back: undefined,
          box: { left: 0, width: "100%", transformOrigin: "100% 50%" },
          initial: { rotateY: forward ? 0 : 108, opacity: forward ? 1 : 0 },
          animate: { rotateY: forward ? 108 : 0, opacity: forward ? [1, 1, 0] : [0, 1, 1] },
        }
      : {
          front: forward ? turn.from + 1 : turn.from,
          back: forward ? turn.to : turn.to + 1,
          box: forward
            ? { left: 0, width: "calc(50% - 1px)", transformOrigin: "calc(100% + 1px) 50%" }
            : { right: 0, width: "calc(50% - 1px)", transformOrigin: "-1px 50%" },
          initial: { rotateY: 0 },
          animate: { rotateY: forward ? 180 : -180 },
        }
  );

  return (
    <section
      aria-label="دفتر جواز السفر"
      className="overflow-x-clip px-0.5"
      // الكتاب العربي: الأسهم تتبع اتجاه القراءة من اليمين
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(first + spread);
        if (e.key === "ArrowRight") go(first - spread);
      }}
    >
      <div className="flex flex-wrap gap-2">
        {SECTIONS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={current === key}
            className={`btn ${current === key ? "btn-primary" : "btn-outline"}`}
            onClick={() => go(pages.findIndex((p) => p.section === key))}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="book mt-3 bg-nile p-3 sm:p-4">
        <div className="relative grid gap-0.5 [perspective:2400px] lg:grid-cols-2">
          {under.map((index, slot) => (
            <div key={index} inert={Boolean(turn)} className="grid min-w-0">
              {face(index, sideOf(slot))}
            </div>
          ))}
          {sheet && (
            <motion.div
              key={`${turn.from}-${turn.to}`}
              inert
              aria-hidden="true"
              className="absolute inset-y-0 z-10 [transform-style:preserve-3d]"
              style={sheet.box}
              initial={sheet.initial}
              animate={sheet.animate}
              transition={FLIP}
              onAnimationComplete={land}
            >
              <div className="absolute inset-0 grid overflow-hidden [backface-visibility:hidden]">
                {face(sheet.front, spread === 1 || !forward ? sideOf(0) : sideOf(1))}
                <Shade from={spread === 1 && !forward ? 0.35 : 0} to={spread === 1 && !forward ? 0 : 0.35} />
              </div>
              <div className="absolute inset-0 grid overflow-hidden [backface-visibility:hidden] [transform:rotateY(180deg)]">
                {sheet.back === undefined ? <div className="leaf leaf-start" /> : face(sheet.back, forward ? sideOf(0) : sideOf(1))}
                <Shade from={0.35} to={0} />
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <button type="button" className="btn btn-outline" disabled={target === 0} onClick={() => go(first - spread)}>
          <ChevronRight size={18} aria-hidden="true" /> السابقة
        </button>
        <span aria-live="polite" className="text-sm text-muted">
          صفحة {num(target + 1)}
          {spread === 2 && target + 1 < pages.length ? ` و${num(target + 2)}` : ""} من {num(pages.length)}
        </span>
        <button type="button" className="btn btn-outline" disabled={target + spread >= pages.length} onClick={() => go(first + spread)}>
          التالية <ChevronLeft size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
