import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { sendMail, siteUrl } from "@/lib/mail";
import { prisma } from "@/lib/prisma";

export type TokenKind = "VERIFY" | "RESET";
const LIFETIME_MS: Record<TokenKind, number> = { VERIFY: 24 * 3_600_000, RESET: 3_600_000 };

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

// رمز جديد لمرة واحدة. نخزن تجزئته فقط، وأي رمز سابق من النوع نفسه يبطل
async function issueToken(userId: string, kind: TokenKind) {
  const token = randomBytes(32).toString("base64url");
  await prisma.authToken.deleteMany({ where: { userId, kind } });
  await prisma.authToken.create({
    data: { userId, kind, tokenHash: hash(token), expiresAt: new Date(Date.now() + LIFETIME_MS[kind]) },
  });
  return token;
}

// يستهلك الرمز ويعيد صاحبه، أو null إن كان خطأ أو منتهيًا أو استُعمل. الحذف الذري يمنع استعماله مرتين
export async function consumeToken(token: string, kind: TokenKind) {
  const row = await prisma.authToken.findUnique({ where: { tokenHash: hash(token) } });
  if (!row || row.kind !== kind || row.expiresAt.getTime() < Date.now()) return null;
  const { count } = await prisma.authToken.deleteMany({ where: { id: row.id } });
  return count === 1 ? row.userId : null;
}

// الإرسال لا يُفشل الطلب: صاحب الحساب يستطيع إعادة الطلب
async function deliver(job: () => Promise<void>) {
  try {
    await job();
    return true;
  } catch (e) {
    console.error("mail failed:", e instanceof Error ? e.message : "unknown");
    return false;
  }
}

export async function sendVerificationEmail(user: { id: string; name: string; email: string }) {
  const url = `${siteUrl(await headers())}/verify-email?token=${await issueToken(user.id, "VERIFY")}`;
  return deliver(() =>
    sendMail({
      to: user.email,
      subject: "أكّد بريدك في آثاريا",
      lines: [`أهلًا ${user.name}،`, "اضغط الزر لتأكيد بريدك الإلكتروني. الرابط صالح 24 ساعة.", "إن لم تنشئ حسابًا في آثاريا فتجاهل هذه الرسالة."],
      action: { label: "تأكيد البريد", url },
    }),
  );
}

export async function sendResetEmail(user: { id: string; name: string; email: string }) {
  const url = `${siteUrl(await headers())}/reset-password?token=${await issueToken(user.id, "RESET")}`;
  return deliver(() =>
    sendMail({
      to: user.email,
      subject: "استعادة كلمة المرور في آثاريا",
      lines: [`أهلًا ${user.name}،`, "طلبت استعادة كلمة المرور. اضغط الزر لاختيار كلمة جديدة. الرابط صالح ساعة واحدة.", "إن لم تطلب ذلك فتجاهل هذه الرسالة، وستبقى كلمتك كما هي."],
      action: { label: "اختيار كلمة مرور جديدة", url },
    }),
  );
}
