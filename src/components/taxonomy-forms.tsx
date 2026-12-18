"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/actions/result";
import { deleteTaxonomy, saveEra, saveGovernorate } from "@/actions/taxonomy";
import { Region } from "@/generated/prisma/enums";
import { REGION_LABEL } from "@/lib/labels";
import { ERA_ART } from "./graphics";

function useSave() {
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, start] = useTransition();
  const run = (action: () => Promise<ActionResult<unknown>>, done?: () => void) =>
    start(async () => {
      setMessage(undefined);
      const r = await action();
      if (r.ok) {
        setMessage({ ok: true, text: "تم الحفظ" });
        done?.();
      } else {
        const detail = Object.values(r.fieldErrors ?? {})[0]?.[0];
        setMessage({ ok: false, text: detail ? `${r.error}: ${detail}` : r.error });
      }
    });
  return { message, pending, run };
}

type Values = Record<string, string | number>;

function Shell({
  kind,
  values,
  inUse,
  children,
}: {
  kind: "governorate" | "era";
  values?: Values;
  inUse?: number;
  children: React.ReactNode;
}) {
  const { message, pending, run } = useSave();
  const [confirming, setConfirming] = useState(false);
  const save = kind === "era" ? saveEra : saveGovernorate;
  const code = values ? String(values.code) : undefined;

  return (
    <form
      className="grid gap-3 py-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        run(() => save(data), values ? undefined : () => form.reset());
      }}
    >
      {code && <input type="hidden" name="code" value={code} />}
      {children}
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <button type="submit" className="btn btn-primary" disabled={pending}>{values ? "حفظ" : "إضافة"}</button>
        {code && !inUse &&
          (confirming ? (
            <>
              <button type="button" className="btn btn-danger" disabled={pending} onClick={() => run(() => deleteTaxonomy({ kind, code }))}>
                تأكيد الحذف
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setConfirming(false)}>تراجع</button>
            </>
          ) : (
            <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>حذف</button>
          ))}
        {Boolean(inUse) && <span className="text-sm text-muted">لا يُحذف لارتباطه بأماكن.</span>}
        <span role="status" className={message?.ok ? "text-success" : "text-danger"}>{message?.text}</span>
      </div>
    </form>
  );
}

const field = (name: string, label: string, values: Values | undefined, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
  <label className="field">
    {label}
    <input name={name} className="input" defaultValue={values?.[name] ?? ""} {...props} />
  </label>
);

export function GovernorateForm({ values, inUse }: { values?: Values; inUse?: number }) {
  return (
    <Shell kind="governorate" values={values} inUse={inUse}>
      {field("name", "اسم المحافظة", values, { required: true, maxLength: 40 })}
      <label className="field">
        الإقليم
        <select name="region" required className="input" defaultValue={values?.region ?? ""}>
          <option value="" disabled>اختر الإقليم</option>
          {Object.values(Region).map((r) => <option key={r} value={r}>{REGION_LABEL[r]}</option>)}
        </select>
      </label>
      {field("latitude", "خط العرض (مركز المحافظة)", values, { required: true, dir: "ltr", inputMode: "decimal" })}
      {field("longitude", "خط الطول", values, { required: true, dir: "ltr", inputMode: "decimal" })}
    </Shell>
  );
}

export function EraForm({ values, inUse }: { values?: Values; inUse?: number }) {
  return (
    <Shell kind="era" values={values} inUse={inUse}>
      {field("name", "اسم العصر أو الحرفة", values, { required: true, maxLength: 40 })}
      {field("period", "الفترة الزمنية", values, { maxLength: 60, placeholder: "مثال: منذ 641 م" })}
      <label className="field sm:col-span-2">
        وصف قصير
        <input name="blurb" className="input" maxLength={200} defaultValue={values?.blurb ?? ""} />
      </label>
      <label className="field">
        الرسم المستخدم
        <select name="art" className="input" defaultValue={values?.art ?? "PHARAONIC"}>
          {Object.entries(ERA_ART).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
        </select>
      </label>
      {field("sortOrder", "الترتيب", values, { type: "number", min: 0, max: 999, defaultValue: values?.sortOrder ?? 10 })}
    </Shell>
  );
}
