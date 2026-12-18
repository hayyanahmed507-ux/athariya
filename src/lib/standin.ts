// معلم بلا صورة حقيقية لا يأخذ صورة معلم آخر: تظهر بطاقته المولَّدة باسمه
// ومحافظته وشعار عصره (انظر LandmarkImage). لذا لا تتكرر أي صورة على أمكنة غيرها.
interface Pictured {
  id: string;
  title: string;
  era: string;
  imageUrl: string;
  imageCredit: string | null;
}

export function addStandIns<T extends Pictured>(list: T[]): (T & { standInFrom?: string })[] {
  return list;
}
