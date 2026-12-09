import { TEAM_DELAY_SEC } from './config';
import { COOK_STATIONS, component, type CookStation } from './menu';
import type { StageState } from './stage';

/** The four other cooks (art and name keys); the player is the fifth. */
export const TEAMMATES = [{ id: 'tm1' }, { id: 'tm2' }, { id: 'tm3' }, { id: 'tm4' }] as const;
export type TeammateId = (typeof TEAMMATES)[number]['id'];

/** Which teammate stands at a cook station while it is theirs. */
export const TEAMMATE_AT: Record<CookStation, TeammateId> = { protein: 'tm1', sauce: 'tm2', veg: 'tm3', pastry: 'tm4' };

/** Pieces of each part the open tickets still need, after what is on the pass, cooking and on the plate. */
export function partsNeeded(s: StageState): Map<string, number> {
  const need = new Map<string, number>();
  for (const t of s.tickets) {
    const dish = s.dishes.find((d) => d.id === t.dish);
    for (const c of dish?.recipe ?? []) if (component(c).station !== 'plate') need.set(c, (need.get(c) ?? 0) + 1);
  }
  for (const c of s.plate) if (need.has(c)) need.set(c, need.get(c)! - 1);
  for (const [c, n] of Object.entries(s.shelf)) if (need.has(c)) need.set(c, need.get(c)! - n);
  for (const st of COOK_STATIONS) {
    for (const slot of s.stations[st]) if (slot.comp && slot.phase !== 'burnt' && need.has(slot.comp)) need.set(slot.comp, need.get(slot.comp)! - 1);
  }
  return need;
}

/**
 * The cooks at the stations the player does not run: they keep the pass stocked with what the open
 * tickets need, a little slower than the player, and never let anything burn.
 */
export function teammatesTick(s: StageState, dt: number): void {
  let need: Map<string, number> | null = null;
  for (const st of COOK_STATIONS) {
    if (s.mine.includes(st)) continue;
    const slots = s.stations[st];
    // a done part goes straight to the pass, even past the shelf limit: teammates never waste food
    slots.forEach((slot, i) => {
      if (slot.phase !== 'ready') return;
      s.shelf[slot.comp!] = (s.shelf[slot.comp!] ?? 0) + 1;
      slots[i] = { comp: null, phase: 'empty', t: 0 };
    });
    need ??= partsNeeded(s);
    const free = slots.findIndex((x) => x.phase === 'empty');
    let best: string | null = null;
    for (const [c, n] of need) if (n > 0 && component(c).station === st && (best === null || n > need.get(best)!)) best = c;
    if (free < 0 || best === null) {
      s.teamWait[st] = 0;
      continue;
    }
    s.teamWait[st] = (s.teamWait[st] ?? 0) + dt;
    if (s.teamWait[st]! < TEAM_DELAY_SEC) continue;
    s.teamWait[st] = 0;
    slots[free] = { comp: best, phase: 'cooking', t: 0 };
    need.set(best, need.get(best)! - 1);
  }
}
