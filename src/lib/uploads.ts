import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { AppError } from "@/lib/errors";
import { deleteFile, putFile, storageReady } from "@/lib/storage";

export const UPLOAD_NAME = /^[0-9a-f-]{36}\.webp$/;
// Vercel يرفض الطلب الأكبر من 4.5 ميجابايت تقريبًا
const MAX_BYTES = 4 * 1024 * 1024;

// يفك ترميز الصورة ويعيد ترميزها، فلا يُحفظ الملف الأصلي ولا بياناته الوصفية
// square: يقص الصورة مربعًا بهذا المقاس (لصور الحسابات)
export async function saveImage(file: File, square?: number): Promise<string> {
  if (file.size > MAX_BYTES) throw new AppError("INVALID", "حجم الصورة أكبر من 4 ميجابايت");

  let output: Buffer;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000 });
    const { format } = await image.metadata();
    if (!format || !["jpeg", "png", "webp"].includes(format)) throw new Error("format");
    output = await image
      .rotate()
      .resize(square
        ? { width: square, height: square, fit: "cover" }
        : { width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new AppError("INVALID", "الملف ليس صورة صالحة (JPG أو PNG أو WebP)");
  }

  const name = `${randomUUID()}.webp`;
  if (!storageReady()) throw new AppError("INVALID", "تخزين الصور غير مُعدّ على الخادم");
  await putFile(name, output, "image/webp");
  return `/uploads/${name}`;
}

// يحذف صورة مرفوعة لم تعد مستخدمة (يتجاهل الصور المؤقتة)
export async function removeImage(url: string) {
  const name = url.startsWith("/uploads/") ? url.slice("/uploads/".length) : "";
  if (UPLOAD_NAME.test(name)) await deleteFile(name).catch(() => {});
}
