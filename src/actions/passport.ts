"use server";

import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { distanceMeters } from "@/lib/geo";
import { prisma } from "@/lib/prisma";
import { checkInSchema } from "@/lib/validation";
import { requireUser } from "@/server/auth";
import { runAction } from "./result";

// تسجيل زيارة ومنح ختم. يُتحقق من المسافة على الخادم،
// ويُتخطى التحقق فقط إذا فعّل صاحب الخادم DEMO_CHECKIN.
export async function checkIn(input: unknown) {
  return runAction(async () => {
    const user = await requireUser();
    const { landmarkId, latitude, longitude } = checkInSchema.parse(input);

    const landmark = await prisma.landmark.findFirst({
      where: { id: landmarkId, status: "APPROVED" },
    });
    if (!landmark) throw new AppError("NOT_FOUND", "المعلم غير موجود");

    const demo = process.env.DEMO_CHECKIN === "true";
    const near =
      latitude !== undefined &&
      longitude !== undefined &&
      distanceMeters(latitude, longitude, landmark.latitude, landmark.longitude) <=
        landmark.checkInRadiusM;

    if (!near && !demo) {
      if (latitude === undefined || longitude === undefined) {
        throw new AppError("INVALID", "فعّل تحديد الموقع لتسجيل الزيارة");
      }
      throw new AppError("TOO_FAR", "أنت بعيد عن المعلم، اقترب منه لتحصل على الختم");
    }

    try {
      const stamp = await prisma.stamp.create({
        data: { userId: user.id, landmarkId, verifiedByGps: near },
      });
      return { id: stamp.id, earnedAt: stamp.earnedAt, verifiedByGps: stamp.verifiedByGps };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new AppError("CONFLICT", "لديك هذا الختم بالفعل");
      }
      throw e;
    }
  });
}
