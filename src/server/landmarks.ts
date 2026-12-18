import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { addStandIns } from "@/lib/standin";
import { requireAdmin, requireUser } from "@/server/auth";

// ما يراه الزوار: معتمد وغير مؤرشف
const visible = { status: "APPROVED", archivedAt: null } as const;
// أسماء المحافظة والعصر تأتي من قاعدة البيانات
const named = { governorateRef: { select: { name: true } }, eraRef: { select: { name: true, art: true } } } as const;

// ما تحتاجه البطاقات والخريطة فقط: الحكاية ونص الصوت لا يُقرآن إلا في صفحة المعلم
export const cardSelect = {
  id: true, title: true, description: true, imageUrl: true, imageCredit: true,
  era: true, governorate: true, region: true, latitude: true, longitude: true, isEndangered: true,
  ...named,
} as const;

export const listApprovedLandmarks = cache(async () =>
  addStandIns(
    await prisma.landmark.findMany({
      where: visible,
      select: cardSelect,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
  ),
);

// من القائمة نفسها، فتتطابق الصورة التعبيرية بين البطاقة وصفحة المعلم
export const getApprovedLandmark = cache(async (id: string) => {
  const card = (await listApprovedLandmarks()).find((l) => l.id === id);
  if (!card) return null;
  const full = await prisma.landmark.findUnique({
    where: { id },
    select: { historicalStory: true, audioText: true, supportTip: true, checkInRadiusM: true, status: true },
  });
  return full && { ...card, ...full };
});

// أرقام الصفحة الرئيسية من قاعدة البيانات مباشرة
export async function getHomeStats() {
  const [landmarks, governorates, stamps] = await Promise.all([
    prisma.landmark.count({ where: visible }),
    prisma.landmark.groupBy({ by: ["governorate"], where: visible }),
    prisma.stamp.count(),
  ]);
  return { landmarks, governorates: governorates.length, stamps };
}

// قائمة المراجعة للمشرف
export async function listPendingLandmarks() {
  await requireAdmin();
  return prisma.landmark.findMany({
    where: { status: "PENDING" },
    include: { ...named, submittedBy: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
}

// كل المعالم المعتمدة (ومنها المؤرشفة) لإدارتها
export async function listManagedLandmarks() {
  await requireAdmin();
  return prisma.landmark.findMany({
    where: { status: "APPROVED" },
    select: { id: true, title: true, archivedAt: true, governorateRef: named.governorateRef, _count: { select: { stamps: true } } },
    orderBy: [{ archivedAt: "asc" }, { createdAt: "desc" }],
  });
}

export async function getManagedLandmark(id: string) {
  await requireAdmin();
  return prisma.landmark.findUnique({ where: { id } });
}

// مساهمات المستخدم الحالي بكل حالاتها
export async function listMySubmissions() {
  const user = await requireUser();
  return prisma.landmark.findMany({
    where: { submittedById: user.id },
    select: { id: true, title: true, status: true },
    orderBy: { createdAt: "desc" },
  });
}
