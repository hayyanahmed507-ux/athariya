import "server-only";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/server/auth";

// جواز السفر الرقمي للمستخدم الحالي مع نسبة الإنجاز
export async function getMyPassport() {
  const user = await requireUser();
  const [stamps, total] = await Promise.all([
    prisma.stamp.findMany({
      where: { userId: user.id, landmark: { status: "APPROVED" } },
      include: {
        landmark: {
          select: { id: true, title: true, governorate: true, region: true, imageUrl: true },
        },
      },
      orderBy: { earnedAt: "asc" },
    }),
    prisma.landmark.count({ where: { status: "APPROVED" } }),
  ]);
  return { stamps, earned: stamps.length, total };
}
