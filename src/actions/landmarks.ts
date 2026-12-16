"use server";

import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { REGION_BY_GOVERNORATE } from "@/lib/regions";
import { landmarkSchema, reviewSchema } from "@/lib/validation";
import { requireAdmin, requireUser } from "@/server/auth";
import { runAction } from "./result";

const MAX_PENDING_PER_USER = 10;

// اقتراح معلم جديد: يبقى PENDING حتى يراجعه مشرف
export async function submitLandmark(input: unknown) {
  return runAction(async () => {
    const user = await requireUser();
    const data = landmarkSchema.parse(input);

    const pending = await prisma.landmark.count({
      where: { submittedById: user.id, status: "PENDING" },
    });
    if (pending >= MAX_PENDING_PER_USER) {
      throw new AppError("RATE_LIMITED", "لديك مساهمات كثيرة قيد المراجعة");
    }

    const landmark = await prisma.landmark.create({
      data: {
        ...data,
        region: REGION_BY_GOVERNORATE[data.governorate],
        status: "PENDING",
        submittedById: user.id,
      },
    });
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
    return { id: landmarkId, status: decision };
  });
}
