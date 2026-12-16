// محدد محاولات في الذاكرة: يكفي لخادم واحد، ويُصفَّر عند إعادة التشغيل
const attempts = new Map<string, { count: number; resetAt: number }>();

export function isRateLimited(key: string, max = 5, windowMs = 15 * 60_000): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    if (attempts.size > 10_000) attempts.clear();
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > max;
}

export const clearAttempts = (key: string) => attempts.delete(key);
