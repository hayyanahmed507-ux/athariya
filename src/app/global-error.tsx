"use client";

import "./globals.css";

// خطأ في الهيكل العام نفسه: رسالة عربية دون أي تفاصيل داخلية
export default function GlobalError({ retry }: { error: Error; retry: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <main className="wrap mt-24 text-center">
          <h1 className="text-3xl font-extrabold">تعذّر فتح الموقع</h1>
          <p className="mt-3 text-muted">حدث خطأ غير متوقع. حاول مرة أخرى.</p>
          <button type="button" onClick={() => retry()} className="btn btn-primary mt-6">إعادة المحاولة</button>
        </main>
      </body>
    </html>
  );
}
