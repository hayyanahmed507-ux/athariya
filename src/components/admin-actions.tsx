"use client";

import { useState, useTransition } from "react";
import { deleteLandmark, reviewLandmark, setArchived } from "@/actions/landmarks";
import type { ActionResult } from "@/actions/result";

// ينفذ الإجراء ويعرض الخطأ إن وجد
function useAdminAction() {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const run = (action: () => Promise<ActionResult<unknown>>) =>
    start(async () => {
      setError(undefined);
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  return { error, pending, run };
}

export function ReviewButtons({ landmarkId }: { landmarkId: string }) {
  const { error, pending, run } = useAdminAction();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn btn-primary" disabled={pending} onClick={() => run(() => reviewLandmark({ landmarkId, decision: "APPROVED" }))}>
        اعتماد
      </button>
      <button type="button" className="btn btn-danger" disabled={pending} onClick={() => run(() => reviewLandmark({ landmarkId, decision: "REJECTED" }))}>
        رفض
      </button>
      <span role="alert" className="text-danger">{error}</span>
    </div>
  );
}

// الحذف على خطوتين لمنع الحذف بالخطأ
export function ManageButtons({ landmarkId, archived, stamps }: { landmarkId: string; archived: boolean; stamps: number }) {
  const { error, pending, run } = useAdminAction();
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-outline" disabled={pending} onClick={() => run(() => setArchived({ landmarkId, archived: !archived }))}>
        {archived ? "إعادة النشر" : "أرشفة"}
      </button>
      {stamps === 0 &&
        (confirming ? (
          <>
            <button type="button" className="btn btn-danger" disabled={pending} onClick={() => run(() => deleteLandmark({ landmarkId }))}>
              تأكيد الحذف النهائي
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setConfirming(false)}>تراجع</button>
          </>
        ) : (
          <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>حذف</button>
        ))}
      <span role="alert" className="text-danger">{error}</span>
    </>
  );
}
