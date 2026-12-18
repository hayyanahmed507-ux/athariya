"use server";

import { headers } from "next/headers";
import { AppError } from "@/lib/errors";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { clearAttempts, clientIp, isRateLimited } from "@/lib/rate-limit";
import { forgotPasswordSchema, resetPasswordSchema, verifyEmailSchema } from "@/lib/validation";
import { requireUser } from "@/server/auth";
import { consumeToken, sendResetEmail, sendVerificationEmail } from "@/server/email-tokens";
import { runAction } from "./result";

// تأكيد البريد بالرمز الذي وصل في الرسالة
export async function verifyEmail(input: unknown) {
  return runAction(async () => {
    const { token } = verifyEmailSchema.parse(input);
    if (await isRateLimited(`verify-ip:${clientIp(await headers())}`, 20)) {
      throw new AppError("RATE_LIMITED", "محاولات كثيرة، انتظر ربع ساعة");
    }
    const userId = await consumeToken(token, "VERIFY");
    if (!userId) throw new AppError("INVALID", "الرابط غير صالح أو انتهت مدته. اطلب رابطًا جديدًا");
    await prisma.user.updateMany({ where: { id: userId, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } });
    return undefined;
  });
}

// إعادة إرسال رابط التأكيد لصاحب الجلسة
export async function resendVerification() {
  return runAction(async () => {
    const user = await requireUser();
    if (user.emailVerifiedAt) throw new AppError("CONFLICT", "بريدك مؤكد بالفعل");
    if (await isRateLimited(`resend:${user.id}`, 3)) {
      throw new AppError("RATE_LIMITED", "أرسلنا لك رسائل كثيرة، انتظر ربع ساعة");
    }
    if (!(await sendVerificationEmail(user))) throw new AppError("INVALID", "تعذّر إرسال الرسالة الآن، حاول لاحقًا");
    return undefined;
  });
}

// طلب استعادة كلمة المرور. الرد واحد سواء وُجد البريد أم لا حتى لا يُكشف من سجّل عندنا
export async function requestPasswordReset(input: unknown) {
  return runAction(async () => {
    const { email } = forgotPasswordSchema.parse(input);
    const ip = clientIp(await headers());
    if ((await isRateLimited(`forgot:${email}`, 3)) || (await isRateLimited(`forgot-ip:${ip}`, 10))) {
      throw new AppError("RATE_LIMITED", "طلبات كثيرة، انتظر ربع ساعة");
    }
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) await sendResetEmail(user);
    return undefined;
  });
}

// اختيار كلمة مرور جديدة بالرمز. يبطل كل الروابط الأخرى ويُصفّر عدّاد المحاولات
export async function resetPassword(input: unknown) {
  return runAction(async () => {
    const { token, password } = resetPasswordSchema.parse(input);
    if (await isRateLimited(`reset-ip:${clientIp(await headers())}`, 20)) {
      throw new AppError("RATE_LIMITED", "محاولات كثيرة، انتظر ربع ساعة");
    }
    const userId = await consumeToken(token, "RESET");
    if (!userId) throw new AppError("INVALID", "الرابط غير صالح أو انتهت مدته. اطلب رابطًا جديدًا");
    const user = await prisma.user.update({
      where: { id: userId },
      data: { password: await hashPassword(password) },
    });
    // وصول الرابط إلى بريده يثبت ملكيته له
    await prisma.user.updateMany({ where: { id: userId, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } });
    await prisma.authToken.deleteMany({ where: { userId } });
    await clearAttempts(`signin:${user.email}`);
    return undefined;
  });
}
