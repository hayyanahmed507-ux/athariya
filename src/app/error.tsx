"use client";

import Link from "next/link";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="wrap mt-20 text-center">
      <h1 className="text-3xl font-extrabold">تعذّر عرض الصفحة</h1>
      <p className="mt-3 text-muted">حدث خطأ غير متوقع. حاول مرة أخرى.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="btn btn-primary">إعادة المحاولة</button>
        <Link href="/" className="btn btn-outline">الصفحة الرئيسية</Link>
      </div>
    </div>
  );
}
