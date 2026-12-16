import "server-only";
import { cache } from "react";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { readSessionUserId } from "@/lib/session";

// المستخدم الحالي من قاعدة البيانات (بدون كلمة المرور)، أو null للزائر.
// قراءة الدور من القاعدة تجعل تغيير الصلاحية أو حذف الحساب ساريًا فورًا.
export const getCurrentUser = cache(async () => {
  const userId = await readSessionUserId();
  if (!userId) return null;
  return prisma.user.findUnique({ where: { id: userId } });
});

// يشترط تسجيل الدخول
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new AppError("UNAUTHENTICATED", "يجب تسجيل الدخول أولًا");
  return user;
}

// يشترط صلاحية المشرف
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new AppError("FORBIDDEN", "هذه العملية متاحة للمشرفين فقط");
  }
  return user;
}
