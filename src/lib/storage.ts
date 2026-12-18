import "server-only";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, put } from "@vercel/blob";

// خارج public لأن Next لا يخدم الملفات المضافة هناك بعد البناء
export const uploadDir = () =>
  path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR ?? "uploads");

// يضبط Vercel أحدهما عند ربط مخزن Blob بالمشروع
const blobStore = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

// قرص Vercel لا يقبل الكتابة، فبلا مخزن لا يمكن حفظ شيء
export const storageReady = () => blobStore() || !process.env.VERCEL;

const onDisk = (key: string) => path.join(uploadDir(), key);

export async function putFile(key: string, data: Buffer, contentType: string) {
  if (blobStore()) {
    await put(key, data, { access: "private", contentType, addRandomSuffix: false, allowOverwrite: true });
    return;
  }
  const file = onDisk(key);
  await mkdir(path.dirname(file), { recursive: true });
  // نكتب في ملف مؤقت ثم نعيد تسميته حتى لا يُقرأ ملف ناقص
  await writeFile(`${file}.tmp`, data);
  await rename(`${file}.tmp`, file);
}

export async function getFile(key: string): Promise<Buffer | null> {
  if (blobStore()) {
    const found = await get(key, { access: "private" });
    return found?.stream ? Buffer.from(await new Response(found.stream).arrayBuffer()) : null;
  }
  return readFile(onDisk(key)).catch(() => null);
}

export async function deleteFile(key: string) {
  if (blobStore()) await del(key);
  else await unlink(onDisk(key));
}
