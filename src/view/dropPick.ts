export interface DropZone<T> { t: T; x: number; y: number; w: number; h: number }

/**
 * The target a dropped dish goes to. Where ranked targets lie on each other (a boss moored in front of
 * the passing boats), the highest rank right under the finger takes it. Otherwise the nearest middle
 * among the boxes grown by `pad`.
 */
export function pickDrop<T extends { rank?: number }>(zones: readonly DropZone<T>[], px: number, py: number, pad: number): T | undefined {
  const under = (p: number) => zones.filter((z) => px >= z.x - p && px <= z.x + z.w + p && py >= z.y - p && py <= z.y + z.h + p);
  const far = (z: DropZone<T>) => Math.hypot(px - z.x - z.w / 2, py - z.y - z.h / 2);
  const nearest = (list: readonly DropZone<T>[]) => list.reduce<DropZone<T> | undefined>((best, z) => (!best || far(z) < far(best) ? z : best), undefined)?.t;
  const exact = under(0).filter((z) => z.t.rank !== undefined);
  const top = Math.max(...exact.map((z) => z.t.rank!));
  return nearest(exact.length ? exact.filter((z) => z.t.rank === top) : under(pad));
}
