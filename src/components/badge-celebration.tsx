"use client";

import { useEffect, useRef, useState } from "react";
import { markBadgesSeen } from "@/actions/passport";
import { num } from "@/lib/labels";
import { Medal } from "./medal";

export interface WonBadge {
  id: string;
  title: string;
  how: string;
  motif: string;
}

const COLORS = ["#e0a63a", "#b04a2a", "#0f4c5c", "#1c7c8c", "#8da56a"];

// احتفال الفوز: نافذة أصلية (تحبس التركيز وتُغلق بـ Esc) تعرض الأوسمة واحدًا تلو الآخر
export function BadgeCelebration({ badges }: { badges: WonBadge[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  // القائمة تُثبت عند أول ظهور حتى لا تختفي مع تحديث الصفحة
  const [queue] = useState(badges);
  const [index, setIndex] = useState(0);
  const badge = queue[index];

  useEffect(() => {
    if (queue.length && !ref.current?.open) ref.current?.showModal();
  }, [queue]);

  if (!badge) return null;
  const last = index === queue.length - 1;

  function handleClose() {
    void markBadgesSeen(queue.map((b) => b.id));
  }

  return (
    <dialog
      ref={ref}
      onClose={handleClose}
      aria-labelledby="won-title"
      className="celebrate m-auto w-[min(92vw,26rem)] overflow-hidden border-2 border-nile bg-parchment p-0 text-center text-ink backdrop:bg-nile-deep/80"
    >
      <div className="band" aria-hidden="true" />
      <div key={badge.id} className="relative px-6 py-8">
        <div className="relative mx-auto grid h-52 place-items-center">
          <svg viewBox="-50 -50 100 100" className="rays absolute size-64 text-gold" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
              <path key={i} d="M-2.5-48h5L0-30z" fill="currentColor" transform={`rotate(${i * 22.5})`} />
            ))}
          </svg>
          {Array.from({ length: 28 }, (_, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="confetti absolute size-2.5"
              style={{
                background: COLORS[i % COLORS.length],
                "--dx": `${Math.round(Math.cos(i * 0.9) * (90 + (i % 4) * 30))}px`,
                "--dy": `${Math.round(Math.sin(i * 0.9) * (70 + (i % 3) * 30))}px`,
                animationDelay: `${0.45 + (i % 5) * 0.04}s`,
              } as React.CSSProperties}
            />
          ))}
          <Medal motif={badge.motif} earned className="medal-drop relative h-44 w-38" />
        </div>
        <p className="mt-3 font-bold text-clay">وسام جديد</p>
        <h2 id="won-title" className="text-4xl font-bold">{badge.title}</h2>
        <p className="mt-2 text-muted">{badge.how}</p>
        {queue.length > 1 && <p className="mt-2 text-sm text-muted">{num(index + 1)} من {num(queue.length)}</p>}
        <button type="button" className="btn btn-primary mt-5" onClick={() => (last ? ref.current?.close() : setIndex(index + 1))}>
          {last ? "أضفه إلى جوازي" : "الوسام التالي"}
        </button>
      </div>
    </dialog>
  );
}
