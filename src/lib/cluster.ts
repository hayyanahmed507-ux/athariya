// تجميع النقاط المتقاربة على الشاشة حتى تبقى الخريطة مقروءة مهما كثرت المعالم
export interface Cluster<T> {
  x: number;
  y: number;
  items: T[];
}

// تنضم النقطة إلى أول مجموعة يبعد مركزها أقل من radius، وإلا تبدأ مجموعة جديدة
export function cluster<T>(items: T[], project: (item: T) => [number, number], radius: number): Cluster<T>[] {
  const clusters: Cluster<T>[] = [];
  // شبكة مكانية: نبحث في الخلايا المجاورة فقط بدل كل المجموعات
  const grid = new Map<string, Cluster<T>[]>();

  for (const item of items) {
    const [x, y] = project(item);
    const col = Math.floor(x / radius);
    const row = Math.floor(y / radius);
    let found: Cluster<T> | undefined;
    for (let c = col - 1; c <= col + 1 && !found; c++) {
      for (let r = row - 1; r <= row + 1 && !found; r++) {
        found = grid.get(`${c}:${r}`)?.find((g) => Math.hypot(g.x - x, g.y - y) < radius);
      }
    }
    if (found) {
      found.items.push(item);
      continue;
    }
    const group = { x, y, items: [item] };
    clusters.push(group);
    const key = `${col}:${row}`;
    grid.set(key, [...(grid.get(key) ?? []), group]);
  }
  return clusters;
}
