"use client";

import { shrinkImage, UPLOAD_LIMIT } from "@/lib/shrink-image";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileInput } from "./file-input";
import { saveLandmark, submitLandmark } from "@/actions/landmarks";

const LocationPicker = dynamic(() => import("./location-picker"), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center bg-sand">جارٍ تحميل الخريطة…</p>,
});

export interface LandmarkValues {
  id: string;
  title: string;
  governorate: string;
  era: string;
  description: string;
  historicalStory: string;
  audioText: string;
  latitude: number;
  longitude: number;
  imageUrl: string;
  imageCredit: string | null;
  checkInRadiusM: number;
  isEndangered: boolean;
  supportTip: string | null;
}

// نموذج المساهمة (للمستخدم) والإضافة والتعديل (للمشرف)
type Option = { code: string; name: string };

export function LandmarkForm({
  admin = false,
  values,
  governorates,
  eras,
}: {
  admin?: boolean;
  values?: LandmarkValues;
  governorates: Option[];
  eras: Option[];
}) {
  const router = useRouter();
  const [lat, setLat] = useState(values ? String(values.latitude) : "");
  const [lng, setLng] = useState(values ? String(values.longitude) : "");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, setPending] = useState(false);

  const position: [number, number] | undefined =
    lat && lng && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
      ? [Number(lat), Number(lng)]
      : undefined;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setErrors({});
    // الصورة الكبيرة تُصغَّر هنا، والخادم يتحقق مرة أخرى
    setPending(true);
    setMessage(undefined);
    const image = data.get("image");
    if (image instanceof File && image.size > UPLOAD_LIMIT) {
      const smaller = await shrinkImage(image);
      if (smaller.size > UPLOAD_LIMIT) {
        setPending(false);
        return setMessage({ ok: false, text: "تعذّر تصغير الصورة. اختر صورة JPG أو PNG أو WebP." });
      }
      data.set("image", smaller);
    }
    const result = await (admin ? saveLandmark(data) : submitLandmark(data));
    setPending(false);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setMessage({ ok: false, text: result.error });
      const first = Object.keys(result.fieldErrors ?? {})[0];
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (admin) {
      router.push("/admin?saved=1");
    } else {
      form.reset();
      setLat("");
      setLng("");
      setMessage({ ok: true, text: "وصلت مساهمتك، وستظهر بعد مراجعة المشرف." });
      router.refresh();
    }
  }

  const error = (name: string) =>
    errors[name] && <span className="text-sm text-danger">{errors[name][0]}</span>;
  const input = (name: keyof LandmarkValues, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">
      {label}
      <input name={name} className="input" defaultValue={String(values?.[name] ?? "")} {...props} />
      {error(name)}
    </label>
  );
  const area = (name: keyof LandmarkValues, label: string, rows: number, maxLength: number, placeholder: string) => (
    <label className="field">
      {label}
      <textarea name={name} className="input" rows={rows} maxLength={maxLength} required placeholder={placeholder} defaultValue={String(values?.[name] ?? "")} />
      {error(name)}
    </label>
  );

  return (
    <form method="post" onSubmit={handleSubmit} className="panel grid gap-5 p-5 sm:p-6">
      {values && <input type="hidden" name="id" value={values.id} />}
      {input("title", "اسم المعلم أو الحرفة", { required: true, maxLength: 120 })}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="field">
          المحافظة
          <select name="governorate" required className="input" defaultValue={values?.governorate ?? ""}>
            <option value="" disabled>اختر المحافظة</option>
            {governorates.map((g) => <option key={g.code} value={g.code}>{g.name}</option>)}
          </select>
          {error("governorate")}
        </label>
        <label className="field">
          العصر أو نوع التراث
          <select name="era" required className="input" defaultValue={values?.era ?? ""}>
            <option value="" disabled>اختر العصر</option>
            {eras.map((e) => <option key={e.code} value={e.code}>{e.name}</option>)}
          </select>
          {error("era")}
        </label>
      </div>

      {area("description", "وصف قصير", 3, 600, "جملة أو جملتان عن المكان…")}
      {area("historicalStory", "الحكاية", 8, 5000, "ما تاريخه؟ ومن يحافظ عليه اليوم؟…")}
      {area("audioText", "مقدمة الراوي الصوتي", 3, 3000, "أهلًا بك في…")}
      <p className="-mt-3 text-sm text-muted">يقرأ الراوي اسم المكان ثم هذه المقدمة ثم الحكاية، فاكتب هنا جملة ترحيب قصيرة دون تكرار الحكاية.</p>

      <fieldset className="grid gap-3">
        <legend className="font-semibold">الموقع: انقر على الخريطة أو اكتب الإحداثيات</legend>
        <div className="isolate h-72 overflow-hidden rounded-xl border border-line">
          <LocationPicker position={position} onPick={(a, b) => { setLat(String(a)); setLng(String(b)); }} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="field">
            خط العرض
            <input name="latitude" dir="ltr" inputMode="decimal" required className="input" value={lat} onChange={(e) => setLat(e.target.value)} />
            {error("latitude")}
          </label>
          <label className="field">
            خط الطول
            <input name="longitude" dir="ltr" inputMode="decimal" required className="input" value={lng} onChange={(e) => setLng(e.target.value)} />
            {error("longitude")}
          </label>
        </div>
      </fieldset>

      <div className="grid gap-3">
        {values && <Image src={values.imageUrl} alt="الصورة الحالية" width={320} height={200} unoptimized className="h-40 w-64 rounded-xl object-cover" />}
        <label className="field">
          {values ? "استبدال الصورة" : "صورة (اختيارية)"} — JPG أو PNG أو WebP، والكبيرة تُصغَّر تلقائيًا
          <FileInput name="image" />
        </label>
      </div>

      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input type="checkbox" name="isEndangered" defaultChecked={values?.isEndangered} className="size-5 accent-[#0f4c5c]" />
        تراث أو حرفة مهددة بالاندثار
      </label>
      {input("supportTip", "كيف يمكن للزائر دعمه؟ (اختياري)", { maxLength: 300 })}

      {admin && (
        <div className="grid gap-5 sm:grid-cols-2">
          {input("imageCredit", "مصدر الصورة أو اسم المصور", { maxLength: 200 })}
          {input("checkInRadiusM", "نطاق ختم الزيارة بالأمتار", {
            type: "number", min: 50, max: 20000, required: true,
            defaultValue: values?.checkInRadiusM ?? 1000,
          })}
        </div>
      )}

      <p role="status" className={`font-bold empty:hidden ${message?.ok ? "text-success" : "text-danger"}`}>{message?.text}</p>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "جارٍ الحفظ…" : admin ? "حفظ المعلم" : "أرسل للمراجعة"}
      </button>
    </form>
  );
}
