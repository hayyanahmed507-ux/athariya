import "server-only";

// الأول Resend (api.resend.com). فإن لم يُضبط أو رفض الرسالة فجيميل عبر كلمة مرور التطبيق.
// بلا أيٍّ منهما لا يُرسل شيء، وتُطبع الروابط في سجل الخادم للتجربة المحلية
const resendReady = () => Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
const gmailReady = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
export const mailEnabled = () => resendReady() || gmailReady();

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// عنوان الموقع الذي تُبنى عليه الروابط: APP_URL ثم رأس الطلب
export function siteUrl(headers: Headers) {
  const fixed = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (fixed) return fixed;
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!host) return "http://localhost:3000";
  const proto = headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

interface Message {
  to: string;
  subject: string;
  /** السطور فقط، ويُضاف الرابط والزر تلقائيًا */
  lines: string[];
  action: { label: string; url: string };
}

// يرسل رسالة بزر واحد. يرمي خطأ إن رفضها الخادم
export async function sendMail({ to, subject, lines, action }: Message) {
  if (!mailEnabled()) {
    // محليًا فقط: الرابط يفتح مباشرة دون بريد حقيقي
    if (process.env.NODE_ENV !== "production") console.info(`[mail] ${subject}\n${action.url}`);
    else console.warn("[mail] RESEND_API_KEY أو MAIL_FROM غير مضبوط، لم تُرسل الرسالة");
    return;
  }
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#1f2a30;line-height:1.8">
<h2 style="color:#0f4c5c;margin:0 0 12px">آثاريا</h2>
${lines.map((l) => `<p style="margin:0 0 12px">${escapeHtml(l)}</p>`).join("")}
<p style="margin:20px 0"><a href="${escapeHtml(action.url)}" style="background:#0f4c5c;color:#fff;padding:12px 22px;text-decoration:none;display:inline-block">${escapeHtml(action.label)}</a></p>
<p style="margin:0;color:#6b7780;font-size:13px">إن لم يعمل الزر، انسخ هذا الرابط إلى المتصفح:<br><span dir="ltr">${escapeHtml(action.url)}</span></p>
</div>`;
  const text = `${lines.join("\n")}\n\n${action.label}: ${action.url}`;
  if (resendReady()) {
    try {
      await sendWithResend({ to, subject, html, text });
      return;
    } catch (e) {
      if (!gmailReady()) throw e;
      console.warn("[mail] Resend failed, trying Gmail:", e instanceof Error ? e.message : "unknown");
    }
  }
  await sendWithGmail({ to, subject, html, text });
}

interface Built { to: string; subject: string; html: string; text: string }

async function sendWithResend({ to, subject, html, text }: Built) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, html, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}`);
}

// SMTP لجيميل: يتطلب تحققًا بخطوتين وكلمة مرور تطبيق، ولا يقبل كلمة حساب جيميل العادية
async function sendWithGmail({ to, subject, html, text }: Built) {
  const { default: nodemailer } = await import("nodemailer");
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "") },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transport.sendMail({ from: `آثاريا <${process.env.GMAIL_USER}>`, to, subject, html, text });
}
