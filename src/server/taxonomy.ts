import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/server/auth";

// المحافظات مرتبة أبجديًا، والعصور بالترتيب الذي يحدده المشرف
export const getTaxonomy = cache(async () => {
  const [governorates, eras] = await Promise.all([
    prisma.governorate.findMany(),
    prisma.era.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);
  governorates.sort((a, b) => a.name.localeCompare(b.name, "ar"));
  return { governorates, eras };
});

// للوحة التحكم: مع عدد الأماكن المرتبطة (يمنع حذف المستخدم منها)
export async function listManagedTaxonomy() {
  await requireAdmin();
  const count = { _count: { select: { landmarks: true } } } as const;
  const [governorates, eras] = await Promise.all([
    prisma.governorate.findMany({ include: count }),
    prisma.era.findMany({ include: count, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);
  governorates.sort((a, b) => a.name.localeCompare(b.name, "ar"));
  return { governorates, eras };
}
