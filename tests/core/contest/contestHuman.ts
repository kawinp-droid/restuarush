import { COOK_STATIONS, component, roundChefs, type CookStation, type Course } from '../../../src/core/contest/menu';
import { defaultContest, playerStations, restartRun, type ContestMode, type ContestRound } from '../../../src/core/contest/progress';
import {
  createStage, plateAdd, plateClear, plateDish, serveTo, startCook, takeCooked, tickStage, trashSlot, type StageState,
} from '../../../src/core/contest/stage';
import { partsNeeded } from '../../../src/core/contest/teammates';
import { createRng } from '../../../src/core/rng';

/** Seconds of a quick, practised phone player's hands per action (divided by `speed`). */
const HAND = { cook: 0.8, take: 0.6, plate: 0.5, serve: 0.8, trash: 0.6, clear: 0.5 };

/** One action of the player's hands, or null when there is nothing to do. */
function act(s: StageState): keyof typeof HAND | null {
  const mine = s.mine.filter((x): x is CookStation => x !== 'plate');
  for (const st of mine) {
    const slots = s.stations[st];
    const burnt = slots.findIndex((x) => x.phase === 'burnt');
    if (burnt >= 0 && trashSlot(s, st, burnt)) return 'trash';
    const ready = slots.findIndex((x) => x.phase === 'ready');
    if (ready >= 0 && takeCooked(s, st, ready)) return 'take';
  }
  const here = s.tickets.filter((t) => t.walkLeft <= 0).sort((a, b) => a.patience - b.patience);
  const done = plateDish(s);
  if (done) {
    const t = here.find((x) => x.dish === done.id);
    if (t) {
      serveTo(s, t.id);
      return 'serve';
    }
  }
  // cook what the open tickets still need on my own stations
  const need = partsNeeded(s);
  for (const [c, n] of [...need].sort((a, b) => b[1] - a[1])) {
    const st = component(c).station;
    if (n > 0 && st !== 'plate' && mine.includes(st) && startCook(s, st, c)) return 'cook';
  }
  // plate for the most hurried chef (or carry on with the dish already started)
  const started = s.plate.length ? here.find((t) => s.dishes.find((d) => d.id === t.dish)!.recipe.slice(0, s.plate.length).every((c, i) => c === s.plate[i])) : null;
  const target = started ?? here[0];
  if (!target) return null;
  const dish = s.dishes.find((d) => d.id === target.dish)!;
  if (s.plate.some((c, i) => dish.recipe[i] !== c)) {
    plateClear(s);
    return 'clear';
  }
  if (s.plate.length < dish.recipe.length && plateAdd(s, dish.recipe[s.plate.length])) return 'plate';
  return null;
}

/** One stage played by one pair of hands at `speed` (1.5 = good player, 1.2 = average). */
export function playStage(s: StageState, speed: number): { cleared: boolean; elapsed: number; hats: number } {
  const dt = 0.1;
  let busy = 0;
  // no time limit: unserved chefs cost hats, so a stage always ends; the cap is only a guard
  while (!s.ended && s.elapsed < 1200) {
    tickStage(s, dt);
    if (s.ended) break;
    busy -= dt;
    if (busy > 0) continue;
    const a = act(s);
    busy = a ? HAND[a] / speed : 0;
  }
  return { cleared: s.ended === 'cleared', elapsed: s.elapsed, hats: s.hats };
}

export function playStageLikeAHuman(round: number, course: Course, seed: number, speed: number, mode: ContestMode = 'normal'): { cleared: boolean; elapsed: number; hats: number } {
  const order = restartRun(defaultContest(), seed).order;
  const mine = playerStations({ ...defaultContest(), round: round as ContestRound, order });
  return playStage(createStage(round, course, roundChefs(round, createRng(seed)), mine, seed, mode), speed);
}

/** A whole round (three courses in a row) with one station order; cleared only if all three are. */
export function playRoundLikeAHuman(round: number, seed: number, speed: number, mode: ContestMode = 'normal'): { cleared: boolean; elapsed: number[] } {
  const elapsed: number[] = [];
  for (const course of ['appetizer', 'main', 'dessert'] as const) {
    const r = playStageLikeAHuman(round, course, seed * 7 + elapsed.length, speed, mode);
    if (!r.cleared) return { cleared: false, elapsed };
    elapsed.push(r.elapsed);
  }
  return { cleared: true, elapsed };
}

export const ALL_COOK: readonly CookStation[] = COOK_STATIONS;
