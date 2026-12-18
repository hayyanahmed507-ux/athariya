// أسماء العرض العربية. آمن للاستخدام في المتصفح.
import type { BadgeRule, LandmarkStatus, Region } from "@/generated/prisma/enums";

export const REGION_LABEL: Record<Region, string> = {
  DELTA: "الدلتا والقناة",
  GREATER_CAIRO: "القاهرة الكبرى",
  UPPER_EGYPT: "الصعيد والبحر الأحمر",
  SINAI: "سيناء",
  WESTERN_DESERT: "الصحراء الغربية",
};

export const RULE_LABEL: Record<BadgeRule, string> = {
  STAMPS: "عدد من الأختام",
  GOVERNORATES: "أختام في محافظات مختلفة",
  ENDANGERED: "زيارة أماكن مهددة",
  GOVERNORATE: "أماكن في محافظة",
  REGION: "كل أماكن إقليم",
  ERA: "كل أماكن عصر أو حرفة",
  PLACE: "زيارة مكان محدد",
  ALL: "كل أماكن آثاريا",
};

export const STATUS_LABEL: Record<LandmarkStatus, string> = {
  PENDING: "قيد المراجعة",
  APPROVED: "معتمد",
  REJECTED: "مرفوض",
};

export const REGION_CENTER: Record<Region, [number, number]> = {
  DELTA: [30.9, 31.3],
  GREATER_CAIRO: [30.0, 31.2],
  UPPER_EGYPT: [26.5, 32.0],
  SINAI: [29.5, 33.8],
  WESTERN_DESERT: [27.5, 27.5],
};

// أرقام بالشكل 123 مع أسماء الشهور العربية
const numberFormat = new Intl.NumberFormat("ar-EG-u-nu-latn", { useGrouping: false });
export const num = (n: number) => numberFormat.format(n);

const dateFormat = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { dateStyle: "long", timeZone: "Africa/Cairo" });
export const date = (d: Date) => dateFormat.format(d);


export const distanceLabel = (meters: number) =>
  meters < 1000 ? `${num(Math.round(meters))} م` : `${num(Math.round(meters / 1000))} كم`;
