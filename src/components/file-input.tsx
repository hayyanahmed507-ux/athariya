"use client";

import { useEffect, useRef, useState } from "react";

// حقل رفع صورة بنص عربي، لأن نص المتصفح الأصلي يظهر بلغة الجهاز
export function FileInput({ name }: { name: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");

  // يمسح الاسم عند تفريغ النموذج
  useEffect(() => {
    const form = input.current?.form;
    const clear = () => setFileName("");
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  return (
    <span className="input flex cursor-pointer items-center gap-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-nile">
      <input
        ref={input}
        name={name}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
      />
      <span className="shrink-0 border border-nile px-3 py-1 text-sm font-semibold text-nile">اختر صورة</span>
      <span className="min-w-0 truncate font-normal text-muted" dir="auto">{fileName || "لم تُختر صورة"}</span>
    </span>
  );
}
