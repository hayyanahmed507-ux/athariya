"use server";

import { revalidatePath } from "next/cache";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isRateLimited } from "@/lib/rate-limit";
import { removeImage, saveImage } from "@/lib/uploads";
import { adminLandmarkSchema, idSchema, landmarkSchema, reviewSchema } from "@/lib/validation";
import { requireAdmin, requireVerifiedUser } from "@/server/auth";
import { runAction } from "./result";

const MAX_PENDING_PER_USER = 10;

const imageFrom = (form: FormData) => {
  const file = form.get("image");
  return file instanceof File && file.size > 0 ? file : null;
};
const placeholder = (art: string) => `/images/landmarks/${art.toLowerCase()}.svg`;
const refresh = () => revalidatePath("/", "layout");

// يتأكد من وجود المحافظة والعصر، ويشتق الإقليم والرسم المؤقت
async function lookup(governorate: string, era: string) {
  const [g, e] = await Promise.all([
    prisma.governorate.findUnique({ where: { code: governorate } }),
    prisma.era.findUnique({ where: { code: era } }),
  ]);
  if (!g || !e) throw new AppError("INVALID", g ? "العصر غير موجود" : "المحافظة غير موجودة");
  return { region: g.region, art: e.art };
}

// اقتراح معلم جديد: يبقى PENDING حتى يراجعه مشرف
export async function submitLandmark(form: FormData) {
  return runAction(async () => {
    const user = await requireVerifiedUser();
    const data = landmarkSchema.parse(Object.fromEntries(form));
    if (await isRateLimited(`submit:${user.id}`, 20, 60 * 60_000)) {
      throw new AppError("RATE_LIMITED", "أرسلت مساهمات كثيرة، حاول بعد ساعة");
    }

    const pending = await prisma.landmark.count({
      where: { submittedById: user.id, status: "PENDING" },
    });
    if (pending >= MAX_PENDING_PER_USER) {
      throw new AppError("RATE_LIMITED", "لديك مساهمات كثيرة قيد المراجعة");
    }

    const { region, art } = await lookup(data.governorate, data.era);
    // الصورة تُحفظ بعد نجاح كل الفحوص
    const file = imageFrom(form);
    const landmark = await prisma.landmark.create({
      data: {
        ...data,
        imageUrl: file ? await saveImage(file) : placeholder(art),
        region,
        status: "PENDING",
        submittedById: user.id,
      },
    });
    refresh();
    return { id: landmark.id, status: landmark.status };
  });
}

// قرار المشرف: اعتماد أو رفض. الشرط على PENDING يمنع تغيير قرار سابق.
export async function reviewLandmark(input: unknown) {
  return runAction(async () => {
    await requireAdmin();
    const { landmarkId, decision } = reviewSchema.parse(input);

    const { count } = await prisma.landmark.updateMany({
      where: { id: landmarkId, status: "PENDING" },
      data: { status: decision },
    });
    if (count === 0) {
      throw new AppError("NOT_FOUND", "لا يوجد اقتراح قيد المراجعة بهذا المعرّف");
    }
    refresh();
    return { id: landmarkId, status: decision };
  });
}

// إضافة أو تعديل معلم من لوحة التحكم. بدون id يُنشأ معلم معتمد.
export async function saveLandmark(form: FormData) {
  return runAction(async () => {
    await requireAdmin();
    const data = adminLandmarkSchema.parse(Object.fromEntries(form));
    const rawId = form.get("id");
    const id = rawId ? idSchema.parse(rawId) : null;

    const current = id ? await prisma.landmark.findUnique({ where: { id } }) : null;
    if (id && !current) throw new AppError("NOT_FOUND", "المعلم غير موجود");

    const { region, art } = await lookup(data.governorate, data.era);
    const file = imageFrom(form);
    const uploaded = file ? await saveImage(file) : null;
    const values = { ...data, region };

    const saved = current
      ? await prisma.landmark.update({
          where: { id: current.id },
          data: { ...values, imageUrl: uploaded ?? current.imageUrl },
        })
      : await prisma.landmark.create({
          data: { ...values, imageUrl: uploaded ?? placeholder(art), status: "APPROVED" },
        });

    if (uploaded && current) await removeImage(current.imageUrl);
    refresh();
    return { id: saved.id };
  });
}

// الأرشفة تخفي المعلم دون المساس بأختام الزوار
export async function setArchived(input: { landmarkId: string; archived: boolean }) {
  return runAction(async () => {
    await requireAdmin();
    const id = idSchema.parse(input.landmarkId);
    const { count } = await prisma.landmark.updateMany({
      where: { id },
      data: { archivedAt: input.archived === true ? new Date() : null },
    });
    if (count === 0) throw new AppError("NOT_FOUND", "المعلم غير موجود");
    refresh();
    return { id };
  });
}

// الحذف النهائي مسموح فقط لمعلم لم يحصل أحد على ختمه
export async function deleteLandmark(input: { landmarkId: string }) {
  return runAction(async () => {
    await requireAdmin();
    const id = idSchema.parse(input.landmarkId);

    // الشرط داخل عملية الحذف نفسها حتى لا يُمنح ختم بين الفحص والحذف
    const current = await prisma.landmark.findUnique({ where: { id } });
    const { count } = await prisma.landmark.deleteMany({ where: { id, stamps: { none: {} } } });
    if (count === 0) {
      if (!current) throw new AppError("NOT_FOUND", "المعلم غير موجود");
      throw new AppError("CONFLICT", "لهذا المعلم أختام لدى الزوار، استخدم الأرشفة بدل الحذف");
    }
    if (current) await removeImage(current.imageUrl);
    refresh();
    return { id };
  });
}
