import type { Metadata } from "next";
import { AccountForm } from "@/components/account-form";
import { ResendButton } from "@/components/email-forms";
import { SignOutButton } from "@/components/sign-out-button";
import { mailEnabled } from "@/lib/mail";
import { requirePageUser } from "@/server/guards";

export const metadata: Metadata = { title: "حسابي" };

export default async function AccountPage() {
  const user = await requirePageUser("/account");
  return (
    <div className="wrap mt-8 max-w-xl">
      <h1 className="text-4xl font-bold">حسابي</h1>
      <p className="mt-1 text-muted" dir="ltr">{user.email}</p>
      {mailEnabled() && (
        <div className="mt-2 mb-6">
          {user.emailVerifiedAt ? (
            <p className="text-sm font-bold text-success">البريد مؤكد</p>
          ) : (
            <div className="panel grid gap-2 p-4">
              <p className="font-bold">بريدك لم يؤكَّد بعد</p>
              <ResendButton />
            </div>
          )}
        </div>
      )}
      <AccountForm name={user.name} avatarUrl={user.avatarUrl} />
      <div className="mt-6 flex justify-end"><SignOutButton /></div>
    </div>
  );
}
