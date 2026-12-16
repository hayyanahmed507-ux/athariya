"use server";

import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { clearAttempts, isRateLimited } from "@/lib/rate-limit";
import { createSession, destroySession } from "@/lib/session";
import { signInSchema, signUpSchema } from "@/lib/validation";
import { runAction } from "./result";

// تجزئة وهمية تجعل زمن الرد متقاربًا سواء وُجد البريد أم لا
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword("no-such-account"));

// إنشاء حساب جديد. الدور دائمًا USER ولا يُقرأ من المدخلات.
export async function signUp(input: unknown) {
  return runAction(async () => {
    const { name, email, password } = signUpSchema.parse(input);
    try {
      const user = await prisma.user.create({
        data: { name, email, password: await hashPassword(password), role: "USER" },
      });
      await createSession(user.id);
      return { id: user.id, name: user.name, role: user.role };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new AppError("CONFLICT", "هذا البريد مسجل بالفعل");
      }
      throw e;
    }
  });
}

// تسجيل الدخول مع حد للمحاولات ورسالة موحّدة لا تكشف وجود الحساب
export async function signIn(input: unknown) {
  return runAction(async () => {
    const { email, password } = signInSchema.parse(input);
    const key = `signin:${email}`;
    if (isRateLimited(key)) {
      throw new AppError("RATE_LIMITED", "محاولات كثيرة، انتظر ربع ساعة");
    }

    const user = await prisma.user.findUnique({
      where: { email },
      omit: { password: false },
    });
    const valid = await verifyPassword(password, user?.password ?? (await getDummyHash()));
    if (!user || !valid) {
      throw new AppError("UNAUTHENTICATED", "البريد أو كلمة المرور غير صحيحة");
    }

    clearAttempts(key);
    await createSession(user.id);
    return { id: user.id, name: user.name, role: user.role };
  });
}

// تسجيل الخروج بحذف كوكي الجلسة
export async function signOut() {
  return runAction(async () => {
    await destroySession();
    return undefined;
  });
}
