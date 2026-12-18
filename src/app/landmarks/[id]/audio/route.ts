import { prisma } from "@/lib/prisma";
import { clientIp } from "@/lib/rate-limit";
import { getNarration, narrationEnabled, NarrationLimit, narrationText, type Narration } from "@/server/narration";

// توليد قصة طويلة قد يتجاوز دقيقة
export const maxDuration = 120;

// Vercel يحد حجم الرد الكامل ولا يحد الرد المتدفق
const stream = (data: Uint8Array) =>
  new ReadableStream({
    start(controller) {
      for (let at = 0; at < data.length; at += 65_536) controller.enqueue(data.slice(at, at + 65_536));
      controller.close();
    },
  });

// النص يأتي من قاعدة البيانات للأماكن المنشورة فقط، فلا يستطيع أحد توليد نص من عنده
export async function GET(request: Request, ctx: RouteContext<"/landmarks/[id]/audio">) {
  const { id } = await ctx.params;
  const place = await prisma.landmark.findFirst({
    where: { id, status: "APPROVED", archivedAt: null },
    select: { title: true, audioText: true, historicalStory: true },
  });
  if (!place || !narrationEnabled()) return new Response(null, { status: 404 });

  let narration: Narration;
  try {
    narration = await getNarration(narrationText(place), clientIp(request.headers));
  } catch (error) {
    if (error instanceof NarrationLimit) return new Response(null, { status: 429, headers: { "retry-after": "3600" } });
    console.error("Narration failed:", error instanceof Error ? error.message : error);
    return new Response(null, { status: 502 });
  }

  const { audio, type } = narration;
  const headers: Record<string, string> = {
    "content-type": type,
    "accept-ranges": "bytes",
    "cache-control": "public, max-age=31536000, immutable",
  };
  // دعم طلبات الأجزاء: يحتاجها Safari والتقديم والترجيع
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!range) return new Response(stream(audio), { headers });
  const start = Number(range[1]);
  const end = Math.min(range[2] ? Number(range[2]) : audio.length - 1, audio.length - 1);
  if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${audio.length}` } });
  headers["content-range"] = `bytes ${start}-${end}/${audio.length}`;
  return new Response(stream(audio.subarray(start, end + 1)), { status: 206, headers });
}
