import type { SaveData } from '../core/save';

export type Board = 'challenge' | 'endless';

/** One shop as stored in the `shops` table (without id / updated_at). */
export interface ShopRow { name: string; stars: number; best_level: number; endless_total: number; avatar: string | null }

export function totalStars(save: SaveData): number {
  return Object.values(save.stars).reduce<number>((a, b) => a + (b ?? 0), 0);
}

/** Highest Challenge level cleared with at least one star (0 when none). */
export function bestLevel(save: SaveData): number {
  let best = 0;
  for (const [lvl, st] of Object.entries(save.stars)) if ((st ?? 0) > 0) best = Math.max(best, Number(lvl));
  return best;
}

/** The row this device uploads; null until the shop has a name. */
export function shopRow(save: SaveData): ShopRow | null {
  if (!save.shopName) return null;
  return { name: save.shopName, stars: totalStars(save), best_level: bestLevel(save), endless_total: Math.floor(save.endless.totalEarned), avatar: save.avatar };
}

/** PostgREST `or` filter matching every shop ranked strictly ahead of `me` on a board. */
export function myRankFilter(board: Board, me: Omit<ShopRow, 'name' | 'avatar'>): string {
  if (board === 'endless') return `endless_total.gt.${me.endless_total}`;
  return `stars.gt.${me.stars},and(stars.eq.${me.stars},best_level.gt.${me.best_level})`;
}
