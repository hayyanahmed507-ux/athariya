"use client";

import { Stamp } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { checkIn } from "@/actions/passport";
import { BadgeCelebration, type WonBadge } from "./badge-celebration";

const locate = () =>
  new Promise<{ latitude: number; longitude: number; accuracy: number } | undefined>((resolve) => {
    if (!navigator.geolocation) return resolve(undefined);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy }),
      () => resolve(undefined),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  });

// زر ختم الزيارة: يقرأ الموقع ثم يتحقق الخادم من المسافة
export function StampButton(props: { landmarkId: string; signedIn: boolean; stamped: boolean; demo: boolean }) {
  const [stamped, setStamped] = useState(props.stamped);
  const [justStamped, setJustStamped] = useState(false);
  const [won, setWon] = useState<WonBadge[]>([]);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleStamp() {
    setPending(true);
    setError(undefined);
    // في وضع العرض لا نطلب الموقع
    const position = props.demo ? undefined : await locate();
    const result = await checkIn({ landmarkId: props.landmarkId, ...position });
    if (result.ok || result.code === "CONFLICT") {
      setStamped(true);
      setJustStamped(result.ok);
      if (result.ok) setWon(result.data.badges);
    } else {
      setError(result.error);
    }
    setPending(false);
  }

  return (
    <section className="panel p-5 text-center">
      {won.length > 0 && <BadgeCelebration badges={won} />}
      {stamped ? (
        <div aria-live="polite">
          {/* حركة ضغط الختم على الورق */}
          <motion.div
            initial={justStamped ? { scale: 2.4, rotate: -35, opacity: 0 } : false}
            animate={{ scale: 1, rotate: -8, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            className="mx-auto grid size-32 place-items-center rounded-full border-4 border-double border-clay text-clay"
          >
            <span className="grid justify-items-center font-black">
              <Stamp size={30} aria-hidden="true" />
              تمت الزيارة
            </span>
          </motion.div>
          <Link href="/passport" className="btn btn-outline mt-4">افتح جواز السفر</Link>
        </div>
      ) : props.signedIn ? (
        <>
          <button type="button" className="btn btn-gold w-full" onClick={handleStamp} disabled={pending}>
            <Stamp size={20} aria-hidden="true" />
            {pending ? "جارٍ التحقق…" : "احصل على ختم الزيارة"}
          </button>
          <p className="mt-2 text-sm text-muted">
            {props.demo ? "وضع العرض: يُمنح الختم دون تحقق من الموقع." : "يجب أن تكون بالقرب من المكان."}
          </p>
          <p role="alert" className="mt-2 text-danger empty:hidden">{error}</p>
        </>
      ) : (
        <>
          <p className="mb-3">سجّل الدخول لتجمع أختام زياراتك.</p>
          <Link href={`/login?next=/landmarks/${props.landmarkId}`} className="btn btn-gold">تسجيل الدخول</Link>
        </>
      )}
    </section>
  );
}
