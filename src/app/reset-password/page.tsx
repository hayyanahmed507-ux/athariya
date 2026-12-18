import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/email-forms";

export const metadata: Metadata = { title: "كلمة مرور جديدة" };

export default async function Page({ searchParams }: PageProps<"/reset-password">) {
  const raw = (await searchParams).token;
  const token = typeof raw === "string" ? raw : "";
  return (
    <div className="wrap mt-12 max-w-md">
      <h1 className="text-3xl font-extrabold">كلمة مرور جديدة</h1>
      {token ? (
        <>
          <p className="mt-2 text-muted">اختر كلمة مرور من 8 أحرف على الأقل.</p>
          <ResetForm token={token} />
        </>
      ) : (
        <p className="mt-4 text-muted">
          الرابط ناقص. <Link className="font-bold text-bronze underline underline-offset-4" href="/forgot-password">اطلب رابطًا جديدًا</Link>
        </p>
      )}
    </div>
  );
}
