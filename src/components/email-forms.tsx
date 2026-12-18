"use client";

import Link from "next/link";
import { useState } from "react";
import { requestPasswordReset, resendVerification, resetPassword, verifyEmail } from "@/actions/email";

type Message = { ok: boolean; text: string } | undefined;

const Status = ({ message }: { message: Message }) => (
  <p role="status" className={`font-bold empty:hidden ${message?.ok ? "text-success" : "text-danger"}`}>{message?.text}</p>
);

// طلب رابط استعادة كلمة المرور
export function ForgotForm() {
  const [message, setMessage] = useState<Message>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const result = await requestPasswordReset(Object.fromEntries(new FormData(event.currentTarget)));
    setMessage(
      result.ok
        ? { ok: true, text: "إن كان هذا البريد مسجلًا عندنا فقد أرسلنا إليه رابط الاستعادة. افحص الوارد والرسائل غير المرغوبة." }
        : { ok: false, text: result.fieldErrors?.email?.[0] ?? result.error },
    );
    setPending(false);
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="panel mt-6 grid gap-4 p-6">
      <label className="field">
        البريد الإلكتروني
        <input name="email" type="email" required className="input" dir="ltr" autoComplete="email" spellCheck={false} />
      </label>
      <Status message={message} />
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "لحظة…" : "أرسل رابط الاستعادة"}</button>
    </form>
  );
}

// كلمة المرور الجديدة بعد فتح الرابط
export function ResetForm({ token }: { token: string }) {
  const [message, setMessage] = useState<Message>();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const result = await resetPassword({ token, ...Object.fromEntries(new FormData(event.currentTarget)) });
    if (result.ok) setDone(true);
    else setMessage({ ok: false, text: result.fieldErrors?.password?.[0] ?? result.error });
    setPending(false);
  }

  if (done) {
    return (
      <div className="panel mt-6 grid gap-4 p-6">
        <p role="status" className="font-bold text-success">تم تغيير كلمة المرور.</p>
        <Link href="/login" className="btn btn-primary">سجّل الدخول</Link>
      </div>
    );
  }
  return (
    <form method="post" onSubmit={handleSubmit} className="panel mt-6 grid gap-4 p-6">
      <label className="field">
        كلمة المرور الجديدة
        <input name="password" type="password" required minLength={8} className="input" dir="ltr" autoComplete="new-password" />
      </label>
      <Status message={message} />
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "لحظة…" : "احفظ كلمة المرور"}</button>
    </form>
  );
}

// زر التأكيد: لا نؤكد بمجرد فتح الرابط حتى لا تستهلكه برامج فحص البريد
export function VerifyButton({ token }: { token: string }) {
  const [message, setMessage] = useState<Message>();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function confirm() {
    setPending(true);
    const result = await verifyEmail({ token });
    if (result.ok) setDone(true);
    else setMessage({ ok: false, text: result.error });
    setPending(false);
  }

  return done ? (
    <div className="panel mt-6 grid gap-4 p-6">
      <p role="status" className="font-bold text-success">تم تأكيد بريدك. أهلًا بك.</p>
      <Link href="/passport" className="btn btn-primary">افتح جواز سفرك</Link>
    </div>
  ) : (
    <div className="panel mt-6 grid gap-4 p-6">
      <button type="button" className="btn btn-primary" onClick={confirm} disabled={pending}>{pending ? "لحظة…" : "أكّد بريدي"}</button>
      <Status message={message} />
    </div>
  );
}

// إعادة إرسال رابط التأكيد
export function ResendButton({ className = "btn btn-outline" }: { className?: string }) {
  const [message, setMessage] = useState<Message>();
  const [pending, setPending] = useState(false);

  async function resend() {
    setPending(true);
    const result = await resendVerification();
    setMessage(result.ok ? { ok: true, text: "أرسلنا الرابط. افحص الوارد والرسائل غير المرغوبة." } : { ok: false, text: result.error });
    setPending(false);
  }

  return (
    <span className="grid gap-2">
      <button type="button" className={className} onClick={resend} disabled={pending}>{pending ? "لحظة…" : "أرسل الرابط مرة أخرى"}</button>
      <Status message={message} />
    </span>
  );
}
