/**
 * Balance check: a greedy bot plays every level using the real core rules.
 * Each bot action costs ACTION_SEC of game time (a quick but human player).
 * Run: npx vite-node scripts/simulate.ts [maxLevel] [--no-upgrades]
 */
declare const process: { argv: string[]; env: Record<string, string | undefined> };

import { createPizzaPrep, createPlate, plateAdd, plateToItem, prepAddBase, prepAddCheese, prepAddSauce, prepAddTopping } from '../src/core/assembly';
import { itemsMatch } from '../src/core/order';
import { createRound, serve, tick, type RoundState } from '../src/core/round';
import { buyUpgrade, defaultSave, highestUnlockedLevel, recordRound, type SaveData } from '../src/core/save';
import {
  fryerStart, fryerTakePortion, grillFlip, grillPlace, grillTake, grillTrash, iceTake, ovenInsert, ovenTake,
  ovenTrash, sodaStart, sodaTake,
} from '../src/core/stations';
import type { OrderItem } from '../src/core/types';
import { isUpgradeVisible, kitchenStats, UPGRADES, upgradeCost } from '../src/core/upgrades';

const ACTION_SEC = Number(process.env.ACTION_SEC ?? 1.0);
const DT = 0.05;

function needed(s: RoundState): { slot: number; item: OrderItem }[] {
  const out: { slot: number; item: OrderItem }[] = [];
  // Serve the most impatient customers first.
  const order = s.slots.map((c, i) => ({ c, i })).filter((x) => x.c).sort((a, b) => a.c!.patienceLeft - b.c!.patienceLeft);
  for (const { c, i } of order) c!.order.items.forEach((it, k) => { if (!c!.order.served[k]) out.push({ slot: i, item: it }); });
  return out;
}

function tryServeAny(s: RoundState, item: OrderItem, consume: () => void): boolean {
  const n = needed(s).find((x) => itemsMatch(x.item, item));
  if (!n) return false;
  const r = serve(s, n.slot, item);
  if (r.result === 'rejected') return false;
  consume();
  return true;
}

/** One bot decision. Returns seconds the action took (0 = nothing to do). */
function act(s: RoundState): number {
  const need = needed(s);
  const g = s.grill.slots;
  // 1. urgent station work
  let i = g.findIndex((x) => x.phase === 'needFlip');
  if (i >= 0) { grillFlip(s.grill, i); return ACTION_SEC; }
  i = g.findIndex((x) => x.phase === 'burnt');
  if (i >= 0) { grillTrash(s.grill, i); return ACTION_SEC; }
  if (s.ovens[0].phase === 'burnt') { ovenTrash(s.ovens[0]); return ACTION_SEC; }
  if (s.ovens[0].phase === 'done') {
    const item = { kind: 'pizza' as const, toppings: s.ovens[0].toppings };
    if (tryServeAny(s, item, () => ovenTake(s.ovens[0]))) return ACTION_SEC;
    ovenTrash(s.ovens[0]); return ACTION_SEC;
  }
  // 2. serve whatever is ready
  const burger = plateToItem(s.plates[0]);
  if (burger && tryServeAny(s, burger, () => { s.plates[0] = createPlate(); })) return ACTION_SEC;
  for (const f of s.fryers) if (f.phase === 'ready' && tryServeAny(s, { kind: f.food }, () => fryerTakePortion(f))) return ACTION_SEC;
  if (s.sodas[0].phase === 'full' && tryServeAny(s, { kind: 'soda' }, () => sodaTake(s.sodas[0]))) return ACTION_SEC;
  if (s.ices[0].cone > 0) {
    const item = { kind: 'icecream' as const, scoops: s.ices[0].cone as 1 | 2 | 3 };
    if (tryServeAny(s, item, () => iceTake(s.ices[0]))) return ACTION_SEC;
    iceTake(s.ices[0]); return ACTION_SEC;
  }
  // 3. prepare
  const burgers = need.filter((x) => x.item.kind === 'burger');
  const target = burgers[0]?.item;
  if (target && target.kind === 'burger') {
    const p = s.plates[0];
    if (p.toppings.some((t) => !target.toppings.includes(t))) { s.plates[0] = createPlate(); return ACTION_SEC; }
    i = g.findIndex((x) => x.phase === 'done');
    if (i >= 0 && !p.patty) { grillTake(s.grill, i); plateAdd(p, 'patty'); return ACTION_SEC; }
    const cooking = g.filter((x) => x.phase !== 'empty').length + (p.patty ? 1 : 0);
    if (cooking < burgers.length && grillPlace(s.grill) >= 0) return ACTION_SEC;
    if (!p.bun) { plateAdd(p, 'bun'); return ACTION_SEC; }
    const missing = target.toppings.find((t) => !p.toppings.includes(t));
    if (missing) { plateAdd(p, missing); return ACTION_SEC; }
  }
  const wants = (k: OrderItem['kind']) => need.filter((x) => x.item.kind === k);
  for (const food of ['fries', 'chicken'] as const) {
    const idle = s.fryers.find((f) => f.phase === 'empty');
    if (wants(food).length && !s.fryers.some((f) => f.phase !== 'empty' && f.food === food) && idle && fryerStart(idle, food)) return ACTION_SEC;
  }
  if (wants('soda').length && sodaStart(s.sodas[0])) return ACTION_SEC;
  const pz = wants('pizza')[0]?.item;
  if (pz && pz.kind === 'pizza' && s.ovens[0].phase === 'empty') {
    const prep = s.pizzaPreps[0];
    const steps = s.spec.pizzaSteps;
    if (!prep.hasBase) { prepAddBase(prep); return ACTION_SEC; }
    if (steps.sauce && !prep.sauce) { prepAddSauce(prep, steps); return ACTION_SEC; }
    if (steps.cheese && !prep.cheese) { prepAddCheese(prep, steps); return ACTION_SEC; }
    const missing = pz.toppings.find((tp) => !prep.toppings.includes(tp));
    if (missing) { prepAddTopping(prep, missing, steps); return ACTION_SEC; }
    ovenInsert(s.ovens[0], prep, steps); s.pizzaPreps[0] = createPizzaPrep(); return ACTION_SEC;
  }
  const ic = wants('icecream')[0]?.item;
  if (ic && ic.kind === 'icecream' && s.ices[0].cone === 0) {
    s.ices[0].cone = ic.scoops; // hold time is the action cost
    return 0.6 * ic.scoops + 0.2;
  }
  return 0;
}

function playRound(level: number, save: SaveData, seed: number): { coins: number; stars: 0 | 1 | 2 | 3; target: number } {
  const s = createRound(level, kitchenStats(save.upgrades), seed);
  let busy = 0;
  for (;;) {
    for (const e of tick(s, DT)) if (e.type === 'end') return { coins: e.coins, stars: e.stars, target: s.spec.targetCoins };
    busy -= DT;
    if (busy <= 0) busy = act(s) || DT;
  }
}

const maxLevel = Number(process.argv[2] ?? 40);
const upgrades = !process.argv.includes('--no-upgrades');
const SEEDS = 5;
let save = defaultSave();
console.log(`level  target  avgCoins  ratio  stars(min/avg)  bank  ${upgrades ? 'upgrades' : '(no upgrades)'}`);
for (let level = 1; level <= maxLevel; level++) {
  let sum = 0; let minStars = 3; let starSum = 0; let target = 0;
  for (let k = 0; k < SEEDS; k++) {
    const r = playRound(level, save, 1000 * level + k);
    sum += r.coins; minStars = Math.min(minStars, r.stars); starSum += r.stars; target = r.target;
    if (k === 0) save = recordRound(save, level, r.coins, r.stars);
  }
  if (!save.stars[level]) save = { ...save, stars: { ...save.stars, [level]: 1 } }; // keep walking forward
  if (upgrades) {
    for (;;) {
      const top = highestUnlockedLevel(save, null);
      const cheapest = UPGRADES.filter((u) => isUpgradeVisible(u, top))
        .map((u) => ({ u, c: upgradeCost(u, save.upgrades[u.id] ?? 0) }))
        .filter((x) => x.c !== null && x.c <= save.coins)
        .sort((a, b) => a.c! - b.c!)[0];
      if (!cheapest) break;
      save = buyUpgrade(save, cheapest.u.id)!;
    }
  }
  const avg = sum / SEEDS;
  const up = Object.entries(save.upgrades).map(([k, v]) => `${k}${v}`).join(' ');
  console.log(`${String(level).padStart(5)}  ${String(target).padStart(6)}  ${avg.toFixed(0).padStart(8)}  ${(avg / target).toFixed(2).padStart(5)}  ${minStars}/${(starSum / SEEDS).toFixed(1).padStart(3)}  ${String(save.coins).padStart(5)}  ${upgrades ? up : ''}`);
}
