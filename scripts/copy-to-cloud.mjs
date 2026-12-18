// ينسخ القاعدة المحلية إلى Turso، والملفات المرفوعة والتسجيلات إلى Vercel Blob.
// القيم تُقرأ من .env.cloud (لا يُرفع إلى git). لا يكتب فوق قاعدة فيها جداول.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@libsql/client";
import { put } from "@vercel/blob";
import { config } from "dotenv";

config({ path: ".env.cloud", quiet: true });
const { CLOUD_DATABASE_URL, CLOUD_DATABASE_TOKEN, BLOB_READ_WRITE_TOKEN } = process.env;
if (!CLOUD_DATABASE_URL) {
  console.error("Add CLOUD_DATABASE_URL (and CLOUD_DATABASE_TOKEN) to .env.cloud first. See DEPLOY.md.");
  process.exit(1);
}

const source = createClient({ url: process.env.SOURCE_DATABASE_URL ?? "file:./dev.db" });
const target = createClient({ url: CLOUD_DATABASE_URL, authToken: CLOUD_DATABASE_TOKEN });
const objects = async (db) =>
  (await db.execute("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'")).rows;

async function copyDatabase() {
  if ((await objects(target)).length) {
    console.log("The cloud database already has tables: left unchanged.");
    return;
  }
  const schema = await objects(source);
  const tables = schema.filter((o) => o.type === "table");

  // الجدول المشار إليه يُملأ قبل الذي يشير إليه
  const ordered = [];
  const visit = async (name) => {
    if (ordered.includes(name)) return;
    for (const key of (await source.execute(`PRAGMA foreign_key_list("${name}")`)).rows) await visit(key.table);
    ordered.push(name);
  };
  for (const t of tables) await visit(t.name);

  await target.batch(ordered.map((name) => tables.find((t) => t.name === name).sql), "write");
  for (const name of ordered) {
    if (name === "RateLimit") continue;
    const { rows, columns } = await source.execute(`SELECT * FROM "${name}"`);
    const sql = `INSERT INTO "${name}" (${columns.map((c) => `"${c}"`).join(",")}) VALUES (${columns.map(() => "?").join(",")})`;
    for (let at = 0; at < rows.length; at += 100) {
      await target.batch(rows.slice(at, at + 100).map((row) => ({ sql, args: columns.map((c) => row[c]) })), "write");
    }
    console.log(`${name}: ${rows.length}`);
  }
  const indexes = schema.filter((o) => o.type === "index").map((o) => o.sql);
  if (indexes.length) await target.batch(indexes, "write");
  console.log("Database copied.");
}

async function copyFiles() {
  if (!BLOB_READ_WRITE_TOKEN) {
    console.log("No BLOB_READ_WRITE_TOKEN in .env.cloud: files were not copied.");
    return;
  }
  const types = { ".webp": "image/webp", ".mp3": "audio/mpeg", ".wav": "audio/wav" };
  const entries = await readdir("uploads", { recursive: true, withFileTypes: true }).catch(() => []);
  let count = 0;
  for (const entry of entries) {
    const type = types[path.extname(entry.name)];
    if (!entry.isFile() || !type) continue;
    const file = path.join(entry.parentPath, entry.name);
    const key = path.relative("uploads", file).split(path.sep).join("/");
    await put(key, await readFile(file), { access: "private", contentType: type, addRandomSuffix: false, allowOverwrite: true, token: BLOB_READ_WRITE_TOKEN });
    count += 1;
  }
  console.log(`Files copied: ${count}`);
}

try {
  await copyDatabase();
  await copyFiles();
} catch (error) {
  console.error("Copy failed:", error.message);
  console.error("If the database was partly copied, delete it in Turso, create it again and rerun.");
  process.exit(1);
}
