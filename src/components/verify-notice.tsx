import Link from "next/link";
import { mailEnabled } from "@/lib/mail";
import { getCurrentUser } from "@/server/auth";

// شريط يذكّر صاحب الحساب غير المؤكد، ولا يظهر إلا إذا كان الموقع يرسل بريدًا
export async function VerifyNotice() {
  if (!mailEnabled()) return null;
  const user = await getCurrentUser();
  if (!user || user.emailVerifiedAt) return null;
  return (
    <div role="status" className="border-b border-gold/40 bg-gold/15 py-2 text-center text-sm">
      <span className="wrap">
        أكّد بريدك لتحصل على الأختام وتشارك بالأماكن.{" "}
        <Link href="/verify-email" className="font-bold text-bronze underline underline-offset-4">أرسل لي الرابط</Link>
      </span>
    </div>
  );
}
