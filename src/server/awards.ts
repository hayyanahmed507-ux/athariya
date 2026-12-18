import "server-only";
import { computeBadges } from "@/lib/badges";
import { prisma } from "@/lib/prisma";

// يحسب تقدم الأوسمة ويسجل ما اكتمل منها. ما ناله المستخدم لا يُسحب.
export async function syncAwards(userId: string) {
  const [definitions, stamps, places, existing] = await Promise.all([
    prisma.badge.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }),
    prisma.stamp.findMany({
      where: { userId, landmark: { status: "APPROVED" } },
      select: { landmarkId: true, landmark: { select: { governorate: true, isEndangered: true } } },
    }),
    prisma.landmark.findMany({
      where: { status: "APPROVED", archivedAt: null },
      select: { id: true, region: true, era: true, governorate: true, isEndangered: true },
    }),
    prisma.award.findMany({ where: { userId } }),
  ]);

  const badges = computeBadges(definitions, places, stamps);
  const awards = new Map(existing.map((a) => [a.badgeId, a]));
  for (const badge of badges) {
    if (badge.need === 0 || badge.have < badge.need || awards.has(badge.id)) continue;
    // upsert يتحمل تنفيذ طلبين معًا
    const award = await prisma.award.upsert({
      where: { userId_badgeId: { userId, badgeId: badge.id } },
      update: {},
      create: { userId, badgeId: badge.id },
    });
    awards.set(badge.id, award);
  }

  return badges
    .filter((b) => b.need > 0 || awards.has(b.id))
    .map((b) => {
      const award = awards.get(b.id);
      const need = Math.max(b.need, 1);
      return { ...b, need, have: award ? need : b.have, earnedAt: award?.earnedAt ?? null, unseen: Boolean(award && !award.seenAt) };
    });
}
