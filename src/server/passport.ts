import "server-only";
import { Region } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { addStandIns } from "@/lib/standin";
import { requireUser } from "@/server/auth";
import { syncAwards } from "@/server/awards";
import { listRanks } from "@/server/badges";
import { cardSelect } from "@/server/landmarks";

// جواز السفر الرقمي: الأختام والأوسمة والتقدم في كل إقليم
export async function getMyPassport() {
  const user = await requireUser();
  const [stamps, active, account, badges, ranks] = await Promise.all([
    // أختام المعالم المؤرشفة تبقى في الجواز
    prisma.stamp.findMany({
      where: { userId: user.id, landmark: { status: "APPROVED" } },
      include: {
        landmark: {
          select: {
            id: true, title: true, imageUrl: true, archivedAt: true,
            governorateRef: { select: { name: true } },
          },
        },
      },
      orderBy: { earnedAt: "asc" },
    }),
    prisma.landmark.findMany({
      where: { status: "APPROVED", archivedAt: null },
      select: cardSelect,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { createdAt: true } }),
    syncAwards(user.id),
    listRanks(),
  ]);

  const stamped = new Set(stamps.map((s) => s.landmarkId));
  const regions = Object.values(Region).map((region) => {
    const inRegion = active.filter((l) => l.region === region);
    return {
      region,
      earned: inRegion.filter((l) => stamped.has(l.id)).length,
      total: inRegion.length,
    };
  });

  return {
    user: { id: user.id, name: user.name, avatarUrl: user.avatarUrl, createdAt: account.createdAt },
    ranks,
    stamps,
    badges,
    regions,
    // أماكن لم تُختم بعد، ورقم كل منها في السجل
    remaining: addStandIns(active).filter((l) => !stamped.has(l.id)),
    earned: active.filter((l) => stamped.has(l.id)).length,
    total: active.length,
  };
}

export async function hasStamp(userId: string, landmarkId: string) {
  const stamp = await prisma.stamp.findUnique({
    where: { userId_landmarkId: { userId, landmarkId } },
  });
  return stamp !== null;
}
