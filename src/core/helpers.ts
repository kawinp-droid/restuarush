import { EPS, ICE_SCOOP_SEC, MENU_UNLOCK } from './config';
import type { RoundState } from './round';
import { fryerStart, sodaStart } from './stations';
import type { FryFood, MenuId } from './types';

/**
 * Kitchen helpers: hired for the day at one of the small stations, they keep it stocked
 * (cups filled, and the fried food and cones customers wait for). The player still serves.
 */
export const HELPER_SPOTS = ['soda', 'fries', 'icecream'] as const;
export type HelperSpot = (typeof HELPER_SPOTS)[number];

/** Coins for one day's work. */
export const HELPER_WAGE: Record<HelperSpot, number> = { soda: 60, fries: 80, icecream: 100 };
/** A helper is a little slower than the player: it waits this long before starting a job. */
export const HELPER_DELAY = 1.5;
/** Level a station opens at (fries: the fryer, which later fries chicken too). */
export const helperUnlock = (spot: HelperSpot): number => MENU_UNLOCK[spot];

/** Helpers hired on `day` (YYYY-MM-DD); a new day needs hiring again. */
export interface HelperState { day: string; spots: HelperSpot[] }

export function hiredToday(h: HelperState | null, day: string): HelperSpot[] {
  return h && h.day === day ? h.spots : [];
}

interface WithHelpers { coins: number; helpers: HelperState | null }

/** Pay today's wage and put a helper on `spot`. Null when locked, already hired today or too dear. */
export function hireHelper<T extends WithHelpers>(save: T, spot: HelperSpot, day: string, level: number): T | null {
  const today = hiredToday(save.helpers, day);
  if (today.includes(spot) || level < helperUnlock(spot) || save.coins < HELPER_WAGE[spot]) return null;
  return { ...save, coins: save.coins - HELPER_WAGE[spot], helpers: { day, spots: [...today, spot] } };
}

export function parseHelpers(raw: unknown): HelperState | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as { day?: unknown; spots?: unknown };
  if (typeof r.day !== 'string' || !Array.isArray(r.spots)) return null;
  const spots = [...new Set(r.spots.filter((x): x is HelperSpot => (HELPER_SPOTS as readonly unknown[]).includes(x)))];
  return { day: r.day, spots };
}

/** A helper at work in a round: time spent waiting toward its next job. */
export interface HelperWork { spot: HelperSpot; wait: number }

/** Items of `kind` customers still wait for. */
function wanted(s: RoundState, kind: MenuId): number {
  let n = 0;
  for (const c of s.slots) c?.order.items.forEach((it, i) => { if (it.kind === kind && !c.order.served[i]) n++; });
  return n;
}

/** Portions of `food` already frying or ready. */
function inFryers(s: RoundState, food: FryFood): number {
  return s.fryers.reduce((n, f) => n + (f.food !== food ? 0 : f.phase === 'ready' ? f.portions : f.phase === 'frying' ? s.stats.fryerPortions : 0), 0);
}

/** Cone sizes customers wait for that no machine holds yet, in the order they came in. */
function conesNeeded(s: RoundState): number[] {
  const made = s.ices.map((m) => m.cone as number).filter((c) => c > 0);
  const need: number[] = [];
  for (const c of s.slots) {
    c?.order.items.forEach((it, i) => {
      if (it.kind !== 'icecream' || c.order.served[i]) return;
      const k = made.indexOf(it.scoops);
      if (k >= 0) made.splice(k, 1);
      else need.push(it.scoops);
    });
  }
  return need;
}

/** The job waiting at a station, as the time it takes and what doing it means; null when there is none. */
function job(s: RoundState, spot: HelperSpot): { sec: number; run: () => void } | null {
  const menu = s.spec.menu;
  if (spot === 'soda') {
    if (!menu.includes('soda') || !s.sodas.some((x) => x.phase === 'empty')) return null;
    return { sec: HELPER_DELAY, run: () => s.sodas.forEach((x) => sodaStart(x)) };
  }
  if (spot === 'fries') {
    // only what customers wait for beyond what is already frying or ready: idle fries would
    // block a fryer a chicken order needs later
    const next = (): FryFood | null =>
      wanted(s, 'chicken') > inFryers(s, 'chicken') ? 'chicken' : wanted(s, 'fries') > inFryers(s, 'fries') ? 'fries' : null;
    if (!s.fryers.some((f) => f.phase === 'empty') || !next()) return null;
    return {
      sec: HELPER_DELAY,
      run: () => {
        for (const f of s.fryers) {
          const food = next();
          if (!food) break;
          if (f.phase === 'empty') fryerStart(f, food);
        }
      },
    };
  }
  if (!menu.includes('icecream') || s.ices.some((m) => m.holding)) return null;
  const free = s.ices.find((m) => m.cone === 0);
  const scoops = conesNeeded(s)[0];
  if (!free || !scoops) return null;
  return { sec: HELPER_DELAY + ICE_SCOOP_SEC * (scoops - 1), run: () => { free.cone = scoops as 1 | 2 | 3; } };
}

/** Helpers wait while there is work at their station, then do it. */
export function helpersTick(s: RoundState, dt: number): void {
  for (const h of s.helpers) {
    const j = job(s, h.spot);
    if (!j) { h.wait = 0; continue; }
    h.wait += dt;
    if (h.wait >= j.sec - EPS) {
      j.run();
      h.wait = 0;
    }
  }
}
