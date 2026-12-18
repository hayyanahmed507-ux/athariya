"use client";

import { Pause, Play, Square } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { num } from "@/lib/labels";

// الأصوات تصل متأخرة في بعض المتصفحات فنستمع لحدث voiceschanged
const subscribe = (onChange: () => void) => {
  window.speechSynthesis?.addEventListener("voiceschanged", onChange);
  return () => window.speechSynthesis?.removeEventListener("voiceschanged", onChange);
};
const getVoiceName = () => {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  const arabic = voices.find((v) => v.lang.replace("_", "-") === "ar-EG") ?? voices.find((v) => v.lang.startsWith("ar"));
  return arabic?.name ?? "";
};

// src: تسجيل الصوت الواقعي من الخادم. إن لم يُضبط أو تعذر، نقرأ بصوت الجهاز.
export function AudioPlayer({ text, src }: { text: string; src?: string }) {
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  if (!src || failed) return <DevicePlayer text={text} notice={failed ? "تعذّر تحميل الصوت الواقعي، فنقرأ بصوت جهازك." : undefined} />;

  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">اسمع الحكاية</h2>
        <span aria-hidden="true" className={`equalizer ${playing ? "is-playing" : ""}`}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <i key={i} style={{ animationDelay: `${i * 0.11}s` }} />
          ))}
        </span>
      </div>
      {/* preload=none: لا يُولَّد الصوت إلا عند طلب التشغيل */}
      <audio
        className="mt-3 w-full"
        controls
        preload="none"
        src={src}
        aria-label="الحكاية بصوت مسجل"
        onPlay={() => setLoading(true)}
        onPlaying={() => { setLoading(false); setPlaying(true); }}
        onPause={() => { setLoading(false); setPlaying(false); }}
        onEnded={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
      <p role="status" className="mt-2 text-sm text-muted empty:hidden">{loading ? "جارٍ تجهيز الصوت…" : ""}</p>
    </section>
  );
}

function DevicePlayer({ text, notice }: { text: string; notice?: string }) {
  const voiceName = useSyncExternalStore(subscribe, getVoiceName, () => "");
  const [status, setStatus] = useState<"idle" | "playing" | "paused">("idle");
  const [index, setIndex] = useState(0);
  const [rate, setRate] = useState(1);
  const session = useRef(0);

  // جملة جملة: بعض المتصفحات تقطع النص الطويل
  const sentences = text.match(/[^.!؟]+[.!؟]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];

  // نوقف القراءة عند مغادرة الصفحة
  useEffect(
    () => () => {
      session.current += 1;
      window.speechSynthesis?.cancel();
    },
    [],
  );

  function speak(from: number, speed = rate) {
    const synth = window.speechSynthesis;
    const id = ++session.current;
    synth.cancel();
    const next = (i: number) => {
      if (id !== session.current) return;
      if (i >= sentences.length) {
        setStatus("idle");
        setIndex(0);
        return;
      }
      setIndex(i);
      const utterance = new SpeechSynthesisUtterance(sentences[i]);
      utterance.voice = synth.getVoices().find((v) => v.name === voiceName) ?? null;
      utterance.lang = utterance.voice?.lang ?? "ar-EG";
      utterance.rate = speed;
      utterance.onend = () => next(i + 1);
      utterance.onerror = () => {
        if (id === session.current) setStatus("idle");
      };
      synth.speak(utterance);
    };
    setStatus("playing");
    next(from);
  }

  // الإيقاف المؤقت يحفظ رقم الجملة ثم يستأنف منها
  function halt(nextStatus: "idle" | "paused") {
    session.current += 1;
    window.speechSynthesis.cancel();
    setStatus(nextStatus);
    if (nextStatus === "idle") setIndex(0);
  }

  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">اسمع الحكاية</h2>
        {/* أعمدة صوتية تتحرك أثناء القراءة */}
        <span aria-hidden="true" className={`equalizer ${status === "playing" ? "is-playing" : ""}`}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <i key={i} style={{ animationDelay: `${i * 0.11}s` }} />
          ))}
        </span>
      </div>
      {notice && <p role="status" className="mt-2 text-sm text-muted">{notice}</p>}
      {voiceName ? (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            {status === "playing" ? (
              <button type="button" className="btn btn-primary" onClick={() => halt("paused")}>
                <Pause size={18} aria-hidden="true" /> إيقاف مؤقت
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => speak(index)}>
                <Play size={18} aria-hidden="true" /> {status === "paused" ? "استئناف" : "تشغيل"}
              </button>
            )}
            <button type="button" className="btn btn-outline" onClick={() => halt("idle")} disabled={status === "idle"}>
              <Square size={16} aria-hidden="true" /> إنهاء
            </button>
          </div>
          <label className="field mt-3">
            سرعة القراءة
            <select
              className="input"
              value={rate}
              onChange={(e) => {
                const speed = Number(e.target.value);
                setRate(speed);
                if (status === "playing") speak(index, speed);
              }}
            >
              <option value={0.8}>بطيئة</option>
              <option value={1}>عادية</option>
              <option value={1.25}>سريعة</option>
            </select>
          </label>
          <progress className="bar mt-3 h-2 w-full" max={sentences.length} value={status === "idle" ? 0 : index + 1} aria-label="تقدم القراءة" />
          {status !== "idle" && (
            <p className="mt-2 text-sm text-muted">
              الجملة {num(index + 1)} من {num(sentences.length)}: {sentences[index]}
            </p>
          )}
        </>
      ) : (
        <p className="mt-2 text-muted">
          لا يوجد صوت عربي على هذا الجهاز. جرّب متصفح Microsoft Edge، أو أضف صوتًا عربيًا من إعدادات النظام.
        </p>
      )}
    </section>
  );
}
