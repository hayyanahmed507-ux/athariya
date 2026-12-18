// حساب تقدم الأوسمة من تعريفاتها وأختام المستخدم. دالة خالصة دون قاعدة بيانات.
import type { BadgeRule, Region } from "@/generated/prisma/enums";

export interface BadgeDefinition {
  id: string;
  title: string;
  how: string;
  motif: string;
  rule: BadgeRule;
  target: string | null;
  count: number;
}

interface Place {
  id: string;
  region: Region;
  era: string;
  governorate: string;
  isEndangered: boolean;
}

export function computeBadges(
  definitions: BadgeDefinition[],
  places: Place[],
  stamped: { landmarkId: string; landmark: { governorate: string; isEndangered: boolean } }[],
) {
  const ids = new Set(stamped.map((s) => s.landmarkId));
  // كل أماكن المجموعة: المطلوب عددها، والمحقق ما خُتم منها
  const all = (list: Place[]) => [list.filter((p) => ids.has(p.id)).length, list.length];

  return definitions.map(({ id, title, how, motif, rule, target, count }) => {
    const [have, need] = {
      STAMPS: () => [ids.size, count],
      // لا نطلب أكثر مما هو متاح
      GOVERNORATES: () => [
        new Set(stamped.map((s) => s.landmark.governorate)).size,
        Math.min(count, new Set(places.map((p) => p.governorate)).size),
      ],
      ENDANGERED: () => [
        stamped.filter((s) => s.landmark.isEndangered).length,
        Math.min(count, places.filter((p) => p.isEndangered).length),
      ],
      // عدد من أماكن محافظة بعينها، ولا يتجاوز ما فيها
      GOVERNORATE: () => {
        const [done, available] = all(places.filter((p) => p.governorate === target));
        return [done, Math.min(count, available)];
      },
      REGION: () => all(places.filter((p) => p.region === target)),
      ERA: () => all(places.filter((p) => p.era === target)),
      PLACE: () => [ids.has(target ?? "") ? 1 : 0, places.some((p) => p.id === target) ? 1 : 0],
      ALL: () => all(places),
    }[rule]();
    // need = 0 يعني أن الوسام غير متاح حاليًا
    return { id, title, how, motif, have: Math.min(have, need), need };
  });
}
