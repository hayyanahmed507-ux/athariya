import "server-only";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";

// حماية الصفحات: الزائر يُحوَّل لتسجيل الدخول
export async function requirePageUser(next: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

// غير المشرف يرى صفحة "غير موجود"
export async function requirePageAdmin(next = "/admin") {
  const user = await requirePageUser(next);
  if (user.role !== "ADMIN") notFound();
  return user;
}
