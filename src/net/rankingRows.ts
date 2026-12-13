import { allBranchStars } from '../core/branch/progress';
import type { ChefConfig } from '../core/chef';
import type { SaveData } from '../core/save';

/** `contest`: All Star times; `contestNormal`: normal chef contest times (v0.7.2). */
export type Board = 'challenge' | 'endless' | 'contest' | 'contestNormal';

/** One shop as stored in the `shops` table (without id / updated_at). */
export interface ShopRow { name: string; stars: number; best_level: number; endless_total: number; avatar: string | null; contest_ms: number | null; contest_normal_ms: number | null; avatar_config: ChefConfig }

/** Main-shop stars plus every branch's. */
export function totalStars(save: SaveData): number {
  return Object.values(save.stars).reduce<number>((a, b) => a + (b ?? 0), 0) + allBranchStars(save);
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
  return { name: save.shopName, stars: totalStars(save), best_level: bestLevel(save), endless_total: Math.floor(save.endless.totalEarned), avatar: save.avatar, contest_ms: contestMs(save), contest_normal_ms: timeOf(save.contest), avatar_config: save.chef };
}

/** A run's best whole time in ms, once won (null before). */
function timeOf(c: { wins: number; bestMs: number | null }): number | null {
  return c.wins > 0 && c.bestMs !== null && c.bestMs > 0 ? Math.max(1, Math.round(c.bestMs)) : null;
}

/** The best whole All Star run in ms, once won (null before). A normal-mode run never counts here. */
const contestMs = (save: SaveData): number | null => timeOf(save.contest.allStar);

/** PostgREST `or` filter matching every shop ranked strictly ahead of `me` on a board. */
export function myRankFilter(board: Board, me: Omit<ShopRow, 'name' | 'avatar' | 'avatar_config'>): string {
  if (board === 'contest') return `contest_ms.lt.${me.contest_ms ?? 0}`;
  if (board === 'contestNormal') return `contest_normal_ms.lt.${me.contest_normal_ms ?? 0}`;
  if (board === 'endless') return `endless_total.gt.${me.endless_total}`;
  return `stars.gt.${me.stars},and(stars.eq.${me.stars},best_level.gt.${me.best_level})`;
}
