"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { removeImage, saveImage } from "@/lib/uploads";
import { profileSchema } from "@/lib/validation";
import { requireUser } from "@/server/auth";
import { runAction } from "./result";

// كل مستخدم يعدّل حسابه فقط: المعرّف من الجلسة لا من النموذج
export async function updateProfile(form: FormData) {
  return runAction(async () => {
    const user = await requireUser();
    const { name, removePhoto } = profileSchema.parse(Object.fromEntries(form));

    const file = form.get("photo");
    const uploaded = file instanceof File && file.size > 0 ? await saveImage(file, 320) : null;
    const avatarUrl = uploaded ?? (removePhoto ? null : user.avatarUrl);

    await prisma.user.update({ where: { id: user.id }, data: { name, avatarUrl } });
    if (user.avatarUrl && user.avatarUrl !== avatarUrl) await removeImage(user.avatarUrl);
    revalidatePath("/", "layout");
    return { avatarUrl };
  });
}
