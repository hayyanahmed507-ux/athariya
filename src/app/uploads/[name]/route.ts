import { getFile } from "@/lib/storage";
import { UPLOAD_NAME } from "@/lib/uploads";

// يقدّم الصور المرفوعة. التحقق من الاسم يمنع الخروج من مجلد الرفع.
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!UPLOAD_NAME.test(name)) return new Response(null, { status: 404 });
  const data = await getFile(name);
  if (!data) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
