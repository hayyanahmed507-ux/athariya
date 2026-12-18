import "server-only";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/server/auth";

export const listRanks = () => prisma.rank.findMany({ orderBy: { minStamps: "asc" } });

export async function listManagedBadges() {
  await requireAdmin();
  const [badges, ranks, eras, places, governorates] = await Promise.all([
    prisma.badge.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] }),
    listRanks(),
    prisma.era.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.landmark.findMany({ where: { status: "APPROVED" }, select: { id: true, title: true }, orderBy: { title: "asc" } }),
    prisma.governorate.findMany({ orderBy: { name: "asc" } }),
  ]);
  return {
    badges,
    ranks,
    eras: eras.map((e) => ({ value: e.code, name: e.name })),
    places: places.map((p) => ({ value: p.id, name: p.title })),
    governorates: governorates.map((g) => ({ value: g.code, name: g.name })),
  };
}
