"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { eraSchema, governorateSchema, idSchema } from "@/lib/validation";
import { requireAdmin } from "@/server/auth";
import { runAction } from "./result";

const newCode = () => `X_${randomUUID().slice(0, 8).toUpperCase()}`;
const refresh = () => revalidatePath("/", "layout");

async function uniqueName<T>(work: Promise<T>) {
  try {
    return await work;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw new AppError("CONFLICT", "هذا الاسم مستخدم بالفعل");
    }
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
      throw new AppError("NOT_FOUND", "العنصر غير موجود");
    }
    throw e;
  }
}

// بدون code يُضاف عنصر جديد
export async function saveGovernorate(form: FormData) {
  return runAction(async () => {
    await requireAdmin();
    const data = governorateSchema.parse(Object.fromEntries(form));
    const raw = form.get("code");
    const code = raw ? idSchema.parse(raw) : null;

    if (!code) {
      const row = await uniqueName(prisma.governorate.create({ data: { ...data, code: newCode() } }));
      refresh();
      return { code: row.code };
    }
    // تغيير الإقليم ينعكس على أماكن المحافظة في العملية نفسها
    await uniqueName(
      prisma.$transaction([
        prisma.governorate.update({ where: { code }, data }),
        prisma.landmark.updateMany({ where: { governorate: code }, data: { region: data.region } }),
      ]),
    );
    refresh();
    return { code };
  });
}

export async function saveEra(form: FormData) {
  return runAction(async () => {
    await requireAdmin();
    const data = eraSchema.parse(Object.fromEntries(form));
    const raw = form.get("code");
    const code = raw ? idSchema.parse(raw) : null;
    const before = code ? await prisma.era.findUnique({ where: { code } }) : null;
    const row = await uniqueName(
      code
        ? prisma.era.update({ where: { code }, data })
        : prisma.era.create({ data: { ...data, code: newCode() } }),
    );
    const how = `اختم كل الأماكن المصنفة "${row.name}".`;
    if (!code) {
      await prisma.badge.create({
        data: { id: `era-${row.code}`, title: `خبير ${row.name}`, how, motif: row.art, rule: "ERA", target: row.code, sortOrder: 10 + row.sortOrder },
      });
    } else if (before && before.name !== row.name) {
      // نحدّث وسامه التلقائي فقط إن لم يغيّر المشرف اسمه
      await prisma.badge.updateMany({ where: { id: `era-${code}`, title: `خبير ${before.name}` }, data: { title: `خبير ${row.name}`, how } });
    }
    refresh();
    return { code: row.code };
  });
}

// الحذف مسموح فقط لعنصر لا يرتبط به أي مكان
export async function deleteTaxonomy(input: { kind: "governorate" | "era"; code: string }) {
  return runAction(async () => {
    await requireAdmin();
    const code = idSchema.parse(input.code);
    const where = { code, landmarks: { none: {} } };
    const { count } =
      input.kind === "era"
        ? await prisma.era.deleteMany({ where })
        : await prisma.governorate.deleteMany({ where });
    if (count === 0) throw new AppError("CONFLICT", "لا يمكن الحذف: توجد أماكن مرتبطة به");
    if (input.kind === "era") {
      const badges = await prisma.badge.findMany({ where: { rule: "ERA", target: code }, select: { id: true } });
      const ids = badges.map((b) => b.id);
      await prisma.$transaction([
        prisma.award.deleteMany({ where: { badgeId: { in: ids } } }),
        prisma.badge.deleteMany({ where: { id: { in: ids } } }),
      ]);
    }
    refresh();
    return { code };
  });
}
