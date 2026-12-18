import "server-only";
import { createHash } from "node:crypto";
import { isRateLimited } from "@/lib/rate-limit";
import { getFile, putFile, storageReady } from "@/lib/storage";

// قراءة الحكاية بصوت ElevenLabs، وإذا نفد رصيده فبصوت Gemini. يُولَّد الملف مرة واحدة ثم يُقرأ من القرص.
// كل مفتاح يبقى في الخادم ولا يُرسل إلا إلى خدمته
const ELEVENLABS_HOST = "api.elevenlabs.io";
const GEMINI_HOST = "generativelanguage.googleapis.com";

const settings = () => ({
  apiKey: process.env.ELEVENLABS_API_KEY,
  voice: process.env.ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb",
  model: process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2",
  geminiKey: process.env.GEMINI_API_KEY,
  geminiVoice: process.env.GEMINI_TTS_VOICE || "Charon",
  geminiModel: process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts",
});

export const narrationText = (place: { title: string; audioText: string; historicalStory: string }) =>
  // لا نقرأ الحكاية مرتين حين يكون النص المسموع جزءًا من أولها
  `${place.title}. ${place.historicalStory.startsWith(place.audioText) ? "" : `${place.audioText} `}${place.historicalStory}`;

// يتغير المفتاح إذا تغير النص أو الصوت أو النموذج
export function narrationKey(text: string) {
  const { voice, model } = settings();
  return createHash("sha256").update(`${voice}|${model}|${text}`).digest("hex").slice(0, 32);
}

// بلا مكان للحفظ نكتفي بصوت الجهاز، فالتوليد دون حفظ يهدر الرصيد
export const narrationEnabled = () => storageReady() && Boolean(settings().apiKey || settings().geminiKey);

export type Narration = { audio: Buffer; type: "audio/mpeg" | "audio/wav" };

// كل تسجيل جديد يستهلك من الرصيد المجاني، فنحدّه لكل زائر. إعادة الاستماع بلا حد
const NEW_PER_HOUR = 5;
export class NarrationLimit extends Error {}

// طلبان معًا لنفس النص يشتركان في توليد واحد حتى لا ندفع مرتين
const pending = new Map<string, Promise<Narration>>();

export async function getNarration(text: string, visitor: string): Promise<Narration> {
  const key = narrationKey(text);
  const base = `narration/${key}`;
  for (const [ext, type] of [["mp3", "audio/mpeg"], ["wav", "audio/wav"]] as const) {
    const audio = await getFile(`${base}.${ext}`);
    if (audio) return { audio, type };
  }

  let job = pending.get(key);
  if (!job) {
    // يُسجَّل في الخريطة قبل أي انتظار حتى لا يبدأ طلب آخر توليدًا ثانيًا
    job = (async () => {
      if (await isRateLimited(`narration:${visitor}`, NEW_PER_HOUR, 60 * 60_000)) throw new NarrationLimit();
      return generate(text, base);
    })().finally(() => pending.delete(key));
    pending.set(key, job);
  }
  return job;
}

class OutOfCredits extends Error {}

async function generate(text: string, base: string): Promise<Narration> {
  const { apiKey, geminiKey } = settings();
  if (apiKey) {
    try {
      return await save(`${base}.mp3`, await elevenLabs(text), "audio/mpeg");
    } catch (error) {
      // لا ننتقل إلى الاحتياطي إلا عند نفاد الرصيد، فالأعطال العابرة لا تغيّر صوت المكان
      if (!(error instanceof OutOfCredits) || !geminiKey) throw error;
    }
  }
  return save(`${base}.wav`, await gemini(text), "audio/wav");
}

async function save(file: string, audio: Buffer, type: Narration["type"]): Promise<Narration> {
  await putFile(file, audio, type);
  return { audio, type };
}

async function elevenLabs(text: string) {
  const { apiKey, voice, model } = settings();
  const res = await fetch(`https://${ELEVENLABS_HOST}/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": apiKey!, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: model }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    const Failure = res.status === 402 || detail.includes("quota_exceeded") ? OutOfCredits : Error;
    throw new Failure(`ElevenLabs ${res.status}: ${detail}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function gemini(text: string) {
  const { geminiKey, geminiVoice, geminiModel } = settings();
  if (!geminiKey) throw new Error("No narration key is set");
  const res = await fetch(`https://${GEMINI_HOST}/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": geminiKey, "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { voice: geminiVoice } } },
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = (await res.json()) as { candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[] };
  const data = body.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!data) throw new Error("Gemini returned no audio");
  return Buffer.from(data, "base64");
}
