import { BRANCHES, branchDish, branchPart, ICE, type BranchId } from '../../../src/core/branch/data';
import { DRIFT_DROP_PAD } from '../../../src/core/branch/gimmicks';
import {
  addToPlate, binPlate, blendTakes, createKitchen, defaultBranchStats, load, outputOf, plateDish, plateRuined, roundStars, serve, take, tickKitchen, trash,
  type BranchStats, type Kitchen, type Order,
} from '../../../src/core/branch/kitchen';
import { branchLevelSpec } from '../../../src/core/branch/levels';
import type { Stars } from '../../../src/core/types';

/** Seconds a quick, practised phone player's hands take per action (divided by `speed`). */
const HAND = { cook: 0.8, take: 0.9, grab: 0.6, serve: 0.8, trash: 0.6, bin: 0.6 };

interface Job { order: number; dish: string }

/** What still has to go on plate `i` for its job, as a multiset difference. */
function missing(k: Kitchen, i: number, dish: string): string[] {
  const left = [...branchDish(k.spec.branch, dish).parts];
  for (const p of k.plates[i].parts) {
    const j = left.indexOf(p);
    if (j >= 0) left.splice(j, 1);
  }
  return left;
}

const fits = (k: Kitchen, i: number, dish: string): boolean => {
  const need = [...branchDish(k.spec.branch, dish).parts];
  for (const p of k.plates[i].parts) {
    const j = need.indexOf(p);
    if (j < 0) return false;
    need.splice(j, 1);
  }
  return true;
};

/** A boat the finger can still reach (its drop zone is on screen). */
const reachable = (k: Kitchen, o: Order): boolean => k.gimmick.kind !== 'drift' || o.x > 40 - DRIFT_DROP_PAD;

/** Parts on stations that are ready, or cooking, per part id. */
function stock(k: Kitchen): { ready: Map<string, [string, number][]>; cooking: Map<string, number> } {
  const ready = new Map<string, [string, number][]>();
  const cooking = new Map<string, number>();
  for (const s of k.def.stations) k.stations[s.id].forEach((x, i) => {
    if (!x.part) return;
    if (x.phase === 'ready') ready.set(x.part, [...(ready.get(x.part) ?? []), [s.id, i]]);
    else if (x.phase === 'cooking') cooking.set(x.part, (cooking.get(x.part) ?? 0) + (s.kind === 'batch' ? 3 : 1));
    if (x.phase === 'ready' && s.kind === 'batch') cooking.set(x.part, (cooking.get(x.part) ?? 0) + x.portions - 1);
  });
  return { ready, cooking };
}

/** One action; returns its hand cost in seconds (0 = nothing to do). */
function act(k: Kitchen, jobs: (Job | null)[]): number {
  const b = k.spec.branch;
  // burnt parts out
  for (const s of k.def.stations) for (let i = 0; i < k.stations[s.id].length; i++) {
    const x = k.stations[s.id][i];
    if (x.phase === 'burnt' && trash(k, s.id, i)) return HAND.trash;
  }
  // serve a finished plate, bin a ruined one
  for (let i = 0; i < k.plates.length; i++) {
    if (plateRuined(k, i)) { binPlate(k, i); jobs[i] = null; return HAND.bin; }
    const d = plateDish(k, i);
    if (!d) continue;
    const o = k.orders.filter((x) => x.dishes.includes(d) && reachable(k, x)).sort((a, c) => a.patience - c.patience)[0];
    if (o && serve(k, i, o.id).length) { jobs[i] = null; return HAND.serve; }
  }
  // give each plate a dish to build for the most hurried orders
  const taken = new Map<number, string[]>();
  jobs.forEach((j, i) => {
    if (!j) return;
    const o = k.orders.find((x) => x.id === j.order);
    if (!o || !o.dishes.includes(j.dish) || !fits(k, i, j.dish)) { jobs[i] = null; return; }
    taken.set(j.order, [...(taken.get(j.order) ?? []), j.dish]);
  });
  const open = [...k.orders].filter((o) => reachable(k, o)).sort((a, c) => a.patience - c.patience);
  for (let i = 0; i < k.plates.length; i++) {
    if (jobs[i]) continue;
    for (const o of open) {
      const used = [...(taken.get(o.id) ?? [])];
      const d = o.dishes.find((x) => { const j = used.indexOf(x); if (j >= 0) { used.splice(j, 1); return false; } return fits(k, i, x); });
      if (d) { jobs[i] = { order: o.id, dish: d }; taken.set(o.id, [...(taken.get(o.id) ?? []), d]); break; }
    }
  }
  // what every plate still needs
  const need: string[] = [];
  jobs.forEach((j, i) => { if (j) need.push(...missing(k, i, j.dish)); });
  const { ready, cooking } = stock(k);
  // put a part we have onto its plate
  for (let i = 0; i < k.plates.length; i++) {
    const j = jobs[i];
    if (!j) continue;
    for (const part of missing(k, i, j.dish)) {
      const from = branchPart(b, part).from;
      if (from === 'tray' || from === 'pot') { if (addToPlate(k, i, part)) return HAND.grab; }
      const r = ready.get(part);
      if (r?.length) {
        const [st, slot] = r[0];
        const got = take(k, st, slot);
        if (got && addToPlate(k, i, got)) return HAND.take;
      }
    }
  }
  // start cooking what is needed and not on its way
  const want = new Map<string, number>();
  for (const p of need) want.set(p, (want.get(p) ?? 0) + 1);
  for (const [part, n] of want) {
    const pd = branchPart(b, part);
    if (pd.from === 'tray' || pd.from === 'pot') continue;
    const have = (ready.get(part)?.length ?? 0) + (cooking.get(part) ?? 0);
    if (have >= n) continue;
    const s = BRANCHES[b].stations.find((x) => x.id === pd.from)!;
    if (s.kind === 'blend') {
      // a jug already holding this drink's flavour or the ice gets the other; else an empty jug gets the flavour
      const jugs = k.stations[s.id];
      const half = jugs.findIndex((x, i) => x.phase === 'filling' && (x.got.includes(pd.input!) ? blendTakes(k, s.id, i, ICE) : x.got.includes(ICE) && blendTakes(k, s.id, i, pd.input!)));
      if (half >= 0) { load(k, s.id, half, jugs[half].got.includes(ICE) ? pd.input! : ICE); return HAND.cook; }
      const empty = jugs.findIndex((x) => x.phase === 'empty');
      if (empty >= 0 && load(k, s.id, empty, pd.input!)) return HAND.cook;
      continue;
    }
    const slot = k.stations[s.id].findIndex((x) => x.phase === 'empty');
    if (slot < 0) continue;
    const input = s.kind === 'fill' ? part : pd.input!;
    if (!outputOf(k, s.id, input) || !load(k, s.id, slot, input)) continue;
    return HAND.cook;
  }
  return 0;
}

/** One round played by one pair of hands at `speed` (1.5 = good player, 1.2 = average). */
export function playBranch(k: Kitchen, speed: number): { stars: Stars; coins: number; full: boolean } {
  const jobs: (Job | null)[] = k.plates.map(() => null);
  let busy = 0;
  const dt = 0.05;
  while (!k.ended) {
    tickKitchen(k, dt);
    if (k.ended) break;
    busy -= dt;
    if (busy > 0) continue;
    const c = act(k, jobs);
    busy = c / speed;
  }
  return { stars: roundStars(k), coins: k.coins, full: k.boss?.phase === 'full' };
}

export function playBranchLikeAHuman(b: BranchId, level: number, seed: number, speed: number, stats: BranchStats = defaultBranchStats()): { stars: Stars; coins: number; full: boolean } {
  return playBranch(createKitchen(branchLevelSpec(b, level), stats, seed), speed);
}
