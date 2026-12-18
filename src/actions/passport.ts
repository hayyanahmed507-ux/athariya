"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { distanceMeters, impossibleTravel, MAX_ACCURACY_M } from "@/lib/geo";
import { prisma } from "@/lib/prisma";
import { checkInSchema } from "@/lib/validation";
import { requireUser, requireVerifiedUser } from "@/server/auth";
import { syncAwards } from "@/server/awards";
import { runAction } from "./result";

// تسجيل زيارة ومنح ختم. يُتحقق من المسافة على الخادم،
// ويُتخطى التحقق فقط إذا فعّل صاحب الخادم DEMO_CHECKIN.
export async function checkIn(input: unknown) {
  return runAction(async () => {
    const user = await requireVerifiedUser();
    const { landmarkId, latitude, longitude, accuracy } = checkInSchema.parse(input);

    const landmark = await prisma.landmark.findFirst({
      where: { id: landmarkId, status: "APPROVED", archivedAt: null },
    });
    if (!landmark) throw new AppError("NOT_FOUND", "المعلم غير موجود");

    const demo = process.env.DEMO_CHECKIN === "true";
    const precise = accuracy !== undefined && accuracy <= MAX_ACCURACY_M;
    const within =
      latitude !== undefined &&
      longitude !== undefined &&
      distanceMeters(latitude, longitude, landmark.latitude, landmark.longitude) <=
        landmark.checkInRadiusM;
    const near = within && precise;

    if (!near && !demo) {
      if (latitude === undefined || longitude === undefined) {
        throw new AppError("INVALID", "فعّل تحديد الموقع لتسجيل الزيارة");
      }
      if (!precise) {
        throw new AppError("INVALID", "موقعك غير دقيق. فعّل GPS أو الواي فاي ثم أعد المحاولة");
      }
      throw new AppError("TOO_FAR", "أنت بعيد عن المعلم، اقترب منه لتحصل على الختم");
    }

    // لا يُعقل أن يزور مكانين متباعدين خلال دقائق
    if (!demo) {
      const last = await prisma.stamp.findFirst({
        where: { userId: user.id, verifiedByGps: true, landmarkId: { not: landmarkId } },
        orderBy: { earnedAt: "desc" },
        select: { earnedAt: true, landmark: { select: { latitude: true, longitude: true, checkInRadiusM: true } } },
      });
      if (last) {
        const apart =
          distanceMeters(last.landmark.latitude, last.landmark.longitude, landmark.latitude, landmark.longitude) -
          last.landmark.checkInRadiusM -
          landmark.checkInRadiusM;
        if (impossibleTravel(apart, Date.now() - last.earnedAt.getTime())) {
          throw new AppError("TOO_FAR", "زرت مكانًا بعيدًا منذ قليل. أعد المحاولة لاحقًا");
        }
      }
    }

    try {
      const stamp = await prisma.stamp.create({
        data: { userId: user.id, landmarkId, verifiedByGps: near },
      });
      // الأوسمة التي اكتملت بهذا الختم ليحتفل بها المتصفح
      const badges = (await syncAwards(user.id))
        .filter((b) => b.unseen)
        .map(({ id, title, how, motif }) => ({ id, title, how, motif }));
      revalidatePath("/", "layout");
      return { id: stamp.id, earnedAt: stamp.earnedAt, verifiedByGps: stamp.verifiedByGps, badges };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new AppError("CONFLICT", "لديك هذا الختم بالفعل");
      }
      throw e;
    }
  });
}

// بعد مشاهدة الاحتفال حتى لا يتكرر. يعدّل أوسمة صاحب الجلسة فقط.
export async function markBadgesSeen(ids: string[]) {
  return runAction(async () => {
    const user = await requireUser();
    const badgeIds = ids.filter((i) => typeof i === "string").slice(0, 100);
    await prisma.award.updateMany({
      where: { userId: user.id, badgeId: { in: badgeIds }, seenAt: null },
      data: { seenAt: new Date() },
    });
    return undefined;
  });
}
