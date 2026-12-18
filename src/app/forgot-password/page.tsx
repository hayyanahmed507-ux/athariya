import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "@/components/email-forms";

export const metadata: Metadata = { title: "نسيت كلمة المرور" };

export default function Page() {
  return (
    <div className="wrap mt-12 max-w-md">
      <h1 className="text-3xl font-extrabold">نسيت كلمة المرور</h1>
      <p className="mt-2 text-muted">اكتب بريدك وسنرسل لك رابطًا لاختيار كلمة جديدة.</p>
      <ForgotForm />
      <p className="mt-4 text-center">
        <Link className="font-bold text-bronze underline underline-offset-4" href="/login">العودة لتسجيل الدخول</Link>
      </p>
    </div>
  );
}
