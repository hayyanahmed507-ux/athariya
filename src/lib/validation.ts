import { z } from "zod";
import { Era, Governorate } from "@/generated/prisma/enums";
import { EGYPT_BOUNDS } from "@/lib/geo";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email("البريد الإلكتروني غير صالح"));

// bcrypt يتجاهل ما بعد 72 بايت، والحرف العربي يشغل بايتين
const password = z
  .string()
  .min(8, "كلمة المرور 8 أحرف على الأقل")
  .refine((v) => Buffer.byteLength(v, "utf8") <= 72, "كلمة المرور طويلة جدًا");

export const signUpSchema = z.object({
  name: z.string().trim().min(2, "الاسم قصير جدًا").max(60),
  email,
  password,
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "أدخل كلمة المرور").max(200),
});

const latitude = z.coerce.number().min(-90).max(90);
const longitude = z.coerce.number().min(-180).max(180);

const text = (min: number, max: number) =>
  z.string().trim().min(min, `أقل عدد أحرف ${min}`).max(max, `أقصى عدد أحرف ${max}`);

export const landmarkSchema = z.object({
  title: text(3, 120),
  governorate: z.enum(Governorate),
  era: z.enum(Era),
  description: text(20, 600),
  historicalStory: text(50, 5000),
  latitude: latitude
    .min(EGYPT_BOUNDS.minLat, "الموقع خارج مصر")
    .max(EGYPT_BOUNDS.maxLat, "الموقع خارج مصر"),
  longitude: longitude
    .min(EGYPT_BOUNDS.minLng, "الموقع خارج مصر")
    .max(EGYPT_BOUNDS.maxLng, "الموقع خارج مصر"),
  // صورة محلية أو رابط https فقط
  imageUrl: z.union([
    z.string().regex(/^\/images\/[\w\-/]+\.(svg|png|jpe?g|webp)$/),
    z.url({ protocol: /^https$/ }).max(500),
  ]),
  audioText: text(20, 3000),
});

export const idSchema = z.string().min(1).max(64);

export const reviewSchema = z.object({
  landmarkId: idSchema,
  decision: z.enum(["APPROVED", "REJECTED"]),
});

export const checkInSchema = z.object({
  landmarkId: idSchema,
  // الإحداثيات اختيارية لأن وضع العرض لا يحتاجها
  latitude: latitude.optional(),
  longitude: longitude.optional(),
});
