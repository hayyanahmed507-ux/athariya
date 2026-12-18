// يصغّر الصورة الكبيرة داخل المتصفح قبل رفعها، لأن الخادم يرفض الطلب الكبير قبل أن يصله
export const UPLOAD_LIMIT = 4 * 1024 * 1024;
const LONGEST_SIDE = 1920; // المقاس الذي يحفظه الخادم أصلًا

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

// يعيد الملف كما هو إن كان صغيرًا، أو نسخة مصغرة منه. وإن تعذّر فك ترميزه يعيده كما هو
export async function shrinkImage(file: File): Promise<File> {
  if (file.size <= UPLOAD_LIMIT) return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }

  const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return file;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.85, 0.7, 0.55]) {
    let blob = await encode(canvas, "image/webp", quality);
    // متصفح لا يكتب WebP يعيد PNG، فنستعمل JPEG على خلفية بيضاء
    if (blob?.type !== "image/webp") {
      context.globalCompositeOperation = "destination-over";
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      blob = await encode(canvas, "image/jpeg", quality);
    }
    if (blob && blob.size <= UPLOAD_LIMIT) {
      const extension = blob.type === "image/webp" ? "webp" : "jpg";
      return new File([blob], `photo.${extension}`, { type: blob.type });
    }
  }
  return file;
}
