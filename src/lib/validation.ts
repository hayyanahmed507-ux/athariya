import { z } from "zod";
import { BadgeRule, Region } from "@/generated/prisma/enums";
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

const token = z.string().min(20).max(100);
export const forgotPasswordSchema = z.object({ email });
export const verifyEmailSchema = z.object({ token });
export const resetPasswordSchema = z.object({ token, password });

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "أدخل كلمة المرور").max(200),
});

const latitude = z.coerce.number().min(-90).max(90);
const longitude = z.coerce.number().min(-180).max(180);

const text = (min: number, max: number) =>
  z.string().trim().min(min, `أقل عدد أحرف ${min}`).max(max, `أقصى عدد أحرف ${max}`);

// حقل اختياري: الفارغ يُحفظ null
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `أقصى عدد أحرف ${max}`)
    .optional()
    .transform((v) => v || null);

export const landmarkSchema = z.object({
  title: text(3, 120),
  governorate: z.string().min(1, "اختر المحافظة").max(40),
  era: z.string().min(1, "اختر العصر").max(40),
  description: text(20, 600),
  historicalStory: text(50, 5000),
  latitude: latitude
    .min(EGYPT_BOUNDS.minLat, "الموقع خارج مصر")
    .max(EGYPT_BOUNDS.maxLat, "الموقع خارج مصر"),
  longitude: longitude
    .min(EGYPT_BOUNDS.minLng, "الموقع خارج مصر")
    .max(EGYPT_BOUNDS.maxLng, "الموقع خارج مصر"),
  audioText: text(20, 3000),
  // مربع الاختيار يرسل "on" من النموذج
  isEndangered: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
  supportTip: optionalText(300),
});

// حقول إضافية لا يحددها إلا المشرف
export const adminLandmarkSchema = landmarkSchema.extend({
  imageCredit: optionalText(200),
  checkInRadiusM: z.coerce.number().int().min(50).max(20_000),
});

export const governorateSchema = z.object({
  name: text(2, 40),
  region: z.enum(Region),
  latitude: latitude.min(EGYPT_BOUNDS.minLat, "الموقع خارج مصر").max(EGYPT_BOUNDS.maxLat, "الموقع خارج مصر"),
  longitude: longitude.min(EGYPT_BOUNDS.minLng, "الموقع خارج مصر").max(EGYPT_BOUNDS.maxLng, "الموقع خارج مصر"),
});

export const eraSchema = z.object({
  name: text(2, 40),
  period: z.string().trim().max(60).default(""),
  blurb: z.string().trim().max(200).default(""),
  art: z.enum(["PHARAONIC", "GRECO_ROMAN", "COPTIC", "ISLAMIC", "TRADITIONAL_CRAFT", "MODERN", "NATURE", "JEWISH"]),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "الاسم قصير جدًا").max(60),
  removePhoto: z.preprocess((v) => v === "on", z.boolean()),
});

export const badgeSchema = z.object({
  title: text(2, 40),
  how: z.string().trim().max(200).default(""),
  motif: z.enum(["step", "compass", "shield", "pin", "region", "book", "PHARAONIC", "GRECO_ROMAN", "COPTIC", "ISLAMIC", "TRADITIONAL_CRAFT"]),
  rule: z.enum(BadgeRule),
  count: z.coerce.number().int().min(1).max(100).default(1),
  sortOrder: z.coerce.number().int().min(0).max(999),
  active: z.preprocess((v) => v === "on", z.boolean()),
  targetRegion: z.string().max(64).optional(),
  targetEra: z.string().max(64).optional(),
  targetPlace: z.string().max(64).optional(),
  targetGovernorate: z.string().max(64).optional(),
});

export const rankSchema = z.object({
  name: text(2, 40),
  minStamps: z.coerce.number().int().min(0).max(1000),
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
  // هامش خطأ الموقع بالأمتار كما يذكره الجهاز
  accuracy: z.number().min(0).optional(),
});
