import "server-only";
import type { Era, Governorate, Region } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/server/auth";

// المعالم المعتمدة فقط، وهي المتاحة لكل الزوار
export function listApprovedLandmarks(
  filters: { region?: Region; governorate?: Governorate; era?: Era } = {},
) {
  const { region, governorate, era } = filters;
  return prisma.landmark.findMany({
    where: { status: "APPROVED", region, governorate, era },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}

export function getApprovedLandmark(id: string) {
  return prisma.landmark.findFirst({ where: { id, status: "APPROVED" } });
}

// قائمة المراجعة للمشرف
export async function listPendingLandmarks() {
  await requireAdmin();
  return prisma.landmark.findMany({
    where: { status: "PENDING" },
    include: { submittedBy: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
}

// مساهمات المستخدم الحالي بكل حالاتها
export async function listMySubmissions() {
  const user = await requireUser();
  return prisma.landmark.findMany({
    where: { submittedById: user.id },
    orderBy: { createdAt: "desc" },
  });
}
