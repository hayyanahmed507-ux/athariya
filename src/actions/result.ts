import { z } from "zod";
import { AppError } from "@/lib/errors";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; code: string; error: string; fieldErrors?: Record<string, string[]> };

// يوحّد شكل الرد ويمنع تسرب تفاصيل الأخطاء الداخلية إلى المتصفح
export async function runAction<T>(work: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, code: e.code, error: e.message };
    if (e instanceof z.ZodError) {
      return {
        ok: false,
        code: "INVALID",
        error: "تحقق من البيانات المدخلة",
        fieldErrors: z.flattenError(e).fieldErrors as Record<string, string[]>,
      };
    }
    console.error(e);
    return { ok: false, code: "INTERNAL", error: "حدث خطأ غير متوقع، حاول مرة أخرى" };
  }
}
