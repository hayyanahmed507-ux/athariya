"use client";

import { useState, useTransition } from "react";
import { deleteBadge, deleteRank, saveBadge, saveRank } from "@/actions/badges";
import type { ActionResult } from "@/actions/result";
import { BadgeRule, Region } from "@/generated/prisma/enums";
import { REGION_LABEL, RULE_LABEL } from "@/lib/labels";
import { Medal, MOTIF_NAMES } from "./medal";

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

function Shell({
  isNew,
  save,
  remove,
  warning,
  children,
}: {
  isNew: boolean;
  save: (data: FormData) => Promise<ActionResult<unknown>>;
  remove?: () => Promise<ActionResult<unknown>>;
  warning?: string;
  children: React.ReactNode;
}) {
  const { message, pending, run } = useSave();
  const [confirming, setConfirming] = useState(false);
  return (
    <form
      className="grid gap-3 py-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        run(() => save(data), isNew ? () => form.reset() : undefined);
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <button type="submit" className="btn btn-primary" disabled={pending}>{isNew ? "إضافة" : "حفظ"}</button>
        {remove &&
          (confirming ? (
            <>
              <button type="button" className="btn btn-danger" disabled={pending} onClick={() => run(remove)}>تأكيد الحذف</button>
              <button type="button" className="btn btn-outline" onClick={() => setConfirming(false)}>تراجع</button>
              {warning && <span className="text-sm text-danger">{warning}</span>}
            </>
          ) : (
            <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>حذف</button>
          ))}
        <span role="status" className={message?.ok ? "text-success" : "text-danger"}>{message?.text}</span>
      </div>
    </form>
  );
}

export interface BadgeValues {
  id: string;
  title: string;
  how: string;
  motif: string;
  rule: BadgeRule;
  target: string | null;
  count: number;
  active: boolean;
  sortOrder: number;
}
type Option = { value: string; name: string };

export function BadgeForm({ values, eras, places, governorates }: { values?: BadgeValues; eras: Option[]; places: Option[]; governorates: Option[] }) {
  const [rule, setRule] = useState<BadgeRule>(values?.rule ?? "STAMPS");
  const [motif, setMotif] = useState(values?.motif ?? "book");
  const counted = rule === "STAMPS" || rule === "GOVERNORATES" || rule === "ENDANGERED" || rule === "GOVERNORATE";

  const target = (name: string, label: string, options: Option[], selected: string | null | undefined) => (
    <label className="field">
      {label}
      <select name={name} required className="input" defaultValue={selected ?? ""}>
        <option value="" disabled>اختر</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.name}</option>)}
      </select>
    </label>
  );
  const chosen = values?.rule === rule ? values.target : undefined;

  return (
    <Shell
      isNew={!values}
      save={saveBadge}
      remove={values && (() => deleteBadge({ id: values.id }))}
      warning="سيُسحب من كل من ناله. للاحتفاظ به ألغِ «ظاهر» بدل الحذف."
    >
      {values && <input type="hidden" name="id" value={values.id} />}
      <label className="field">
        اسم الوسام
        <input name="title" className="input" required minLength={2} maxLength={40} defaultValue={values?.title} />
      </label>
      <label className="field">
        طريقة الحصول عليه
        <select name="rule" className="input" value={rule} onChange={(e) => setRule(e.target.value as BadgeRule)}>
          {Object.values(BadgeRule).map((r) => <option key={r} value={r}>{RULE_LABEL[r]}</option>)}
        </select>
      </label>
      {counted && (
        <label className="field">
          العدد المطلوب
          <input name="count" type="number" min={1} max={100} required className="input" defaultValue={values?.count ?? 1} />
        </label>
      )}
      {rule === "REGION" && target("targetRegion", "الإقليم", Object.values(Region).map((r) => ({ value: r, name: REGION_LABEL[r] })), chosen)}
      {rule === "ERA" && target("targetEra", "العصر أو الحرفة", eras, chosen)}
      {rule === "GOVERNORATE" && target("targetGovernorate", "المحافظة", governorates, chosen)}
      {rule === "PLACE" && target("targetPlace", "المكان", places, chosen)}
      <label className="field sm:col-span-2">
        الشرح الظاهر للمستخدم (اتركه فارغًا ليُكتب تلقائيًا)
        <input name="how" className="input" maxLength={200} defaultValue={values?.how} />
      </label>
      <div className="flex items-end gap-3">
        <Medal motif={motif} earned className="h-16 w-14 shrink-0" />
        <label className="field flex-1">
          الرسم
          <select name="motif" className="input" value={motif} onChange={(e) => setMotif(e.target.value)}>
            {Object.entries(MOTIF_NAMES).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        الترتيب
        <input name="sortOrder" type="number" min={0} max={999} required className="input" defaultValue={values?.sortOrder ?? 100} />
      </label>
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input type="checkbox" name="active" defaultChecked={values?.active ?? true} className="size-5 accent-[#0f4c5c]" /> ظاهر في الجوازات
      </label>
    </Shell>
  );
}

export function RankForm({ values }: { values?: { id: string; name: string; minStamps: number } }) {
  return (
    <Shell isNew={!values} save={saveRank} remove={values && values.minStamps > 0 ? () => deleteRank({ id: values.id }) : undefined}>
      {values && <input type="hidden" name="id" value={values.id} />}
      <label className="field">
        اللقب
        <input name="name" className="input" required minLength={2} maxLength={40} defaultValue={values?.name} />
      </label>
      <label className="field">
        يبدأ من عدد أختام
        <input name="minStamps" type="number" min={0} max={1000} required className="input" defaultValue={values?.minStamps} readOnly={values?.minStamps === 0} />
      </label>
    </Shell>
  );
}
