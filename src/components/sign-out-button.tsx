"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { signOut } from "@/actions/auth";

export function SignOutButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  // تسجيل الخروج ثم العودة للرئيسية
  const handleSignOut = () =>
    start(async () => {
      await signOut();
      router.replace("/");
      router.refresh();
    });

  return (
    <button type="button" onClick={handleSignOut} disabled={pending} className="btn btn-outline">
      تسجيل الخروج من الحساب
    </button>
  );
}
