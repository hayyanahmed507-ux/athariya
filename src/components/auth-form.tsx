"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn, signUp } from "@/actions/auth";

// لماذا وصلت إلى هنا، وإلى أين ستعود
const destination = (next: string) =>
  next.startsWith("/landmarks/") ? "المكان الذي كنت فيه"
  : next.startsWith("/admin") ? "لوحة التحكم"
  : next === "/contribute" ? "صفحة المساهمة"
  : next === "/account" ? "حسابك"
  : "جواز سفرك";

// نموذج واحد للدخول وإنشاء الحساب
export function AuthForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [pending, setPending] = useState(false);
  const register = mode === "register";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(undefined);
    setFields({});
    const input = Object.fromEntries(new FormData(event.currentTarget));
    const result = await (register ? signUp(input) : signIn(input));
    if (result.ok) {
      router.replace(next);
      router.refresh();
      return;
    }
    setError(result.error);
    setFields(result.fieldErrors ?? {});
    setPending(false);
  }

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="field">
      {label}
      <input name={name} required className="input" aria-invalid={Boolean(fields[name])} {...props} />
      {fields[name] && <span className="text-sm text-danger">{fields[name][0]}</span>}
    </label>
  );

  return (
    <div className="wrap mt-12 max-w-md">
      <h1 className="text-3xl font-extrabold">{register ? "حساب جديد" : "تسجيل الدخول"}</h1>
      <p className="mt-2 text-muted">بعدها نعيدك إلى {destination(next)}.</p>
      <form method="post" onSubmit={handleSubmit} className="panel mt-6 grid gap-4 p-6">
        {register && field("name", "الاسم", { autoComplete: "name", maxLength: 60 })}
        {field("email", "البريد الإلكتروني", { type: "email", autoComplete: "email", dir: "ltr", spellCheck: false })}
        {field("password", "كلمة المرور", {
          type: "password",
          dir: "ltr",
          autoComplete: register ? "new-password" : "current-password",
          minLength: register ? 8 : undefined,
        })}
        <p role="alert" className="text-danger empty:hidden">{error}</p>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "لحظة…" : register ? "أنشئ الحساب" : "دخول"}
        </button>
      </form>
      {!register && (
        <p className="mt-4 text-center">
          <Link className="font-bold text-bronze underline underline-offset-4" href="/forgot-password">نسيت كلمة المرور؟</Link>
        </p>
      )}
      <p className="mt-4 text-center">
        {register ? "لديك حساب؟ " : "ليس لديك حساب؟ "}
        <Link className="font-bold text-bronze underline underline-offset-4" href={`${register ? "/login" : "/register"}?next=${encodeURIComponent(next)}`}>
          {register ? "سجّل الدخول" : "أنشئ حسابًا"}
        </Link>
      </p>
    </div>
  );
}
