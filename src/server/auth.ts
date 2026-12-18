import "server-only";
import { cache } from "react";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { mailEnabled } from "@/lib/mail";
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

// يشترط بريدًا مؤكدًا. لا يُطلب إلا إذا كان الموقع يرسل بريدًا، وإلا لا سبيل إلى التأكيد
export async function requireVerifiedUser() {
  const user = await requireUser();
  if (mailEnabled() && !user.emailVerifiedAt) {
    throw new AppError("FORBIDDEN", "أكّد بريدك الإلكتروني أولًا. أرسلنا لك رابطًا عند التسجيل");
  }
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
