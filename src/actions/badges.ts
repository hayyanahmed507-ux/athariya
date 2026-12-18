"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { Region } from "@/generated/prisma/enums";
import { AppError } from "@/lib/errors";
import { REGION_LABEL } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { badgeSchema, idSchema, rankSchema } from "@/lib/validation";
import { requireAdmin } from "@/server/auth";
import { runAction } from "./result";

const refresh = () => revalidatePath("/", "layout");

// يتحقق من هدف القاعدة ويكتب شرح الحصول تلقائيًا إن تُرك فارغًا
async function describe(rule: string, target: string, count: number) {
  switch (rule) {
    case "STAMPS":
      return { target: null, how: `اجمع ${count} أختام من أي أماكن.` };
    case "GOVERNORATES":
      return { target: null, how: `اختم جوازك في ${count} محافظات مختلفة.` };
    case "ENDANGERED":
      return { target: null, how: `زُر ${count} من الأماكن أو الحرف المهددة بالاندثار.` };
    case "GOVERNORATE": {
      const governorate = await prisma.governorate.findUnique({ where: { code: target } });
      if (!governorate) throw new AppError("INVALID", "اختر المحافظة");
      return { target, how: `اختم ${count} أماكن في محافظة ${governorate.name}.` };
    }
    case "REGION": {
      if (!Object.hasOwn(Region, target)) throw new AppError("INVALID", "اختر الإقليم");
      return { target, how: `اختم كل أماكن إقليم ${REGION_LABEL[target as Region]}.` };
    }
    case "ERA": {
      const era = await prisma.era.findUnique({ where: { code: target } });
      if (!era) throw new AppError("INVALID", "اختر العصر");
      return { target, how: `اختم كل الأماكن المصنفة "${era.name}".` };
    }
    case "PLACE": {
      const place = await prisma.landmark.findFirst({ where: { id: target, status: "APPROVED" } });
      if (!place) throw new AppError("INVALID", "اختر المكان");
      return { target, how: `زُر ${place.title} واحصل على ختمه.` };
    }
    default:
      return { target: null, how: "اختم كل الأماكن المنشورة في آثاريا." };
  }
}

// بدون id يُنشأ وسام جديد
export async function saveBadge(form: FormData) {
  return runAction(async () => {
    await requireAdmin();
    const { targetRegion, targetEra, targetPlace, targetGovernorate, how, ...data } = badgeSchema.parse(Object.fromEntries(form));
    const chosen = { REGION: targetRegion, ERA: targetEra, PLACE: targetPlace, GOVERNORATE: targetGovernorate }[data.rule as "REGION"] ?? "";
    const auto = await describe(data.rule, chosen, data.count);
    const values = { ...data, target: auto.target, how: how || auto.how };

    const raw = form.get("id");
    if (!raw) {
      const row = await prisma.badge.create({ data: values });
      refresh();
      return { id: row.id };
    }
    const id = idSchema.parse(raw);
    const { count } = await prisma.badge.updateMany({ where: { id }, data: values });
    if (count === 0) throw new AppError("NOT_FOUND", "الوسام غير موجود");
    refresh();
    return { id };
  });
}

// حذف الوسام يسحبه ممن ناله. للإبقاء على ذلك استخدم الإخفاء.
export async function deleteBadge(input: { id: string }) {
  return runAction(async () => {
    await requireAdmin();
    const id = idSchema.parse(input.id);
    await prisma.$transaction([
      prisma.award.deleteMany({ where: { badgeId: id } }),
      prisma.badge.deleteMany({ where: { id } }),
    ]);
    refresh();
    return { id };
  });
}

export async function saveRank(form: FormData) {
  return runAction(async () => {
    await requireAdmin();
    const data = rankSchema.parse(Object.fromEntries(form));
    const raw = form.get("id");
    const current = raw ? await prisma.rank.findUnique({ where: { id: idSchema.parse(raw) } }) : null;
    if (raw && !current) throw new AppError("NOT_FOUND", "اللقب غير موجود");
    // لا بد من لقب يبدأ من صفر أختام
    if (current?.minStamps === 0 && data.minStamps !== 0) {
      throw new AppError("INVALID", "لقب البداية يبقى عند 0 أختام");
    }
    try {
      const row = current
        ? await prisma.rank.update({ where: { id: current.id }, data })
        : await prisma.rank.create({ data });
      refresh();
      return { id: row.id };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new AppError("CONFLICT", "الاسم أو عدد الأختام مستخدم في لقب آخر");
      }
      throw e;
    }
  });
}

export async function deleteRank(input: { id: string }) {
  return runAction(async () => {
    await requireAdmin();
    const id = idSchema.parse(input.id);
    const { count } = await prisma.rank.deleteMany({ where: { id, minStamps: { gt: 0 } } });
    if (count === 0) throw new AppError("CONFLICT", "لا يمكن حذف لقب البداية");
    refresh();
    return { id };
  });
}
