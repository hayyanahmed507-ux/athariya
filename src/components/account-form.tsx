"use client";

import { useState } from "react";
import { FileInput } from "./file-input";
import { updateProfile } from "@/actions/account";
import { Avatar } from "./avatar";
import { shrinkImage, UPLOAD_LIMIT } from "@/lib/shrink-image";

export function AccountForm({ name, avatarUrl }: { name: string; avatarUrl: string | null }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    // الصورة الكبيرة تُصغَّر هنا، والخادم يتحقق مرة أخرى
    setPending(true);
    setMessage(undefined);
    const photo = data.get("photo");
    if (photo instanceof File && photo.size > UPLOAD_LIMIT) {
      const smaller = await shrinkImage(photo);
      if (smaller.size > UPLOAD_LIMIT) {
        setPending(false);
        return setMessage({ ok: false, text: "تعذّر تصغير الصورة. اختر صورة JPG أو PNG أو WebP." });
      }
      data.set("photo", smaller);
    }
    const result = await updateProfile(data);
    setPending(false);
    if (!result.ok) {
      return setMessage({ ok: false, text: Object.values(result.fieldErrors ?? {})[0]?.[0] ?? result.error });
    }
    (form.elements.namedItem("photo") as HTMLInputElement).value = "";
    const remove = form.elements.namedItem("removePhoto") as HTMLInputElement | null;
    if (remove) remove.checked = false;
    setMessage({ ok: true, text: "حُفظت التغييرات." });
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="panel grid gap-5 p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <Avatar name={name} url={avatarUrl} size={96} />
        <label className="field flex-1">
          صورتك — JPG أو PNG أو WebP، والكبيرة تُصغَّر تلقائيًا
          <FileInput name="photo" />
        </label>
      </div>
      {avatarUrl && (
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name="removePhoto" className="size-5 accent-[#0f4c5c]" /> إزالة الصورة الحالية
        </label>
      )}
      <label className="field">
        الاسم
        <input name="name" className="input" defaultValue={name} required minLength={2} maxLength={60} autoComplete="name" />
      </label>
      <p role="status" className={`font-bold empty:hidden ${message?.ok ? "text-success" : "text-danger"}`}>{message?.text}</p>
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "جارٍ الحفظ…" : "حفظ"}</button>
    </form>
  );
}
