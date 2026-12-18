import type { Metadata } from "next";
import { ResendButton, VerifyButton } from "@/components/email-forms";
import { getCurrentUser } from "@/server/auth";

export const metadata: Metadata = { title: "تأكيد البريد" };

export default async function Page({ searchParams }: PageProps<"/verify-email">) {
  const raw = (await searchParams).token;
  const token = typeof raw === "string" ? raw : "";
  const user = await getCurrentUser();
  return (
    <div className="wrap mt-12 max-w-md">
      <h1 className="text-3xl font-extrabold">تأكيد البريد الإلكتروني</h1>
      {token ? (
        <>
          <p className="mt-2 text-muted">اضغط الزر لتأكيد أن هذا بريدك.</p>
          <VerifyButton token={token} />
        </>
      ) : user && !user.emailVerifiedAt ? (
        <>
          <p className="mt-2 mb-6 text-muted">لم نؤكد بريدك بعد. سنرسل رابطًا إلى <span dir="ltr">{user.email}</span>.</p>
          <ResendButton />
        </>
      ) : (
        <p className="mt-2 text-muted">{user ? "بريدك مؤكد." : "افتح الرابط الذي وصلك في الرسالة."}</p>
      )}
    </div>
  );
}
