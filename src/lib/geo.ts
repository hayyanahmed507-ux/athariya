const EARTH_RADIUS_M = 6_371_000;

// حدود مصر التقريبية لرفض الإحداثيات الخاطئة
export const EGYPT_BOUNDS = { minLat: 22, maxLat: 31.7, minLng: 24.7, maxLng: 37 };

// المسافة بالأمتار بين نقطتين على سطح الأرض (معادلة هافرسين)
export function distanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
}
