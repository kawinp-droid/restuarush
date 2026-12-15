import { createOrder } from './order';
import { CUSTOMER_SLOTS, GRILL_SLOTS, MENU_UNLOCK, SPECIAL_FROM_LEVEL } from './config';
import type { Customer } from './customers';
import type { LevelSpec } from './levels';
import { createRound, type RoundState } from './round';
import { fryerTick, grillTick, iceTick, ovenTick, sodaTick } from './stations';
import type { CustomerType, KitchenStats, MenuId, OrderItem, Stars } from './types';
import { kitchenStats, type UpgradeId } from './upgrades';

/**
 * Hands-on tutorials. When a menu item, special customers or a bought piece of equipment shows up
 * for the first time, the round waits while a hand points at what to tap or drag, step by step,
 * and the player serves one practice customer. Each tutorial is shown once (save.tutorials).
 */
const FOODS = ['burger', 'fries', 'soda', 'pizza', 'icecream', 'chicken'] as const;
const EQUIPMENT = ['grill', 'plate2', 'soda2', 'oven2', 'pizza2', 'ice2', 'fryer2', 'counter'] as const;
/** Fresh-dough pizza: sauce from level 30, cheese from 35. */
const PIZZA_STEPS = ['sauce', 'cheese'] as const;
export const TUTORIAL_IDS = [...FOODS, 'special', ...PIZZA_STEPS, ...EQUIPMENT] as const;
export type TutorialId = (typeof TUTORIAL_IDS)[number];

export const isTutorialId = (v: unknown): v is TutorialId => (TUTORIAL_IDS as readonly unknown[]).includes(v);

/** What the player may touch during a step. The odd-dish guide (core/oddGuide) adds its own touches:
 *  tomato/onion onto a plate, mushroom anywhere, fries onto a plate, meat onto a pizza board. */
export type TutAct =
  | 'pattyBox' | 'grill' | 'bun' | 'lettuce' | 'tomato' | 'onion' | 'mushroom' | 'plate' | 'selectPlate' | 'potato' | 'chickenTray' | 'fries' | 'oddFries' | 'soda' | 'cup'
  | 'dough' | 'sauce' | 'cheese' | 'pepperoni' | 'prep' | 'pizza' | 'meat' | 'ice' | 'cone';

/** Places on screen the hand can point at; the scene turns them into coordinates. */
export type TutSpot =
  | 'pattyBox' | 'grillPatty' | 'grill' | 'grill0' | 'bun' | 'lettuce' | 'tomato' | 'onion' | 'mushroom' | 'plate0' | 'plate1' | 'plate2' | 'plate3' | 'potato' | 'chickenTray' | 'fryer' | 'fryer1' | 'fries' | 'fries1' | 'soda'
  | 'cup0' | 'cup1' | 'dough' | 'sauce' | 'cheese' | 'pepperoni' | 'prep' | 'prep1' | 'oven0' | 'oven1' | 'ovenFree' | 'ice' | 'cone0' | 'cone1'
  | 'customer0' | 'customer1' | 'customer2' | 'customer3' | 'counter' | 'trash';

export interface TutStep {
  /** i18n key of the instruction. */
  text: string;
  /** Shown instead of `text` while the player has to wait (food cooking). */
  waitText?: string;
  at: TutSpot;
  /** A drag: from `at` to here. */
  to?: TutSpot;
  /** null: an information step the player closes with a button. */
  allow: TutAct | null;
  ready?: (s: RoundState) => boolean;
  done?: (s: RoundState) => boolean;
}

export interface Tutorial {
  /** i18n key of the heading. */
  title: string;
  steps: TutStep[];
  /** Practice customers: their order, and their type when it is not a normal customer. */
  customers: { items: OrderItem[]; type?: CustomerType }[];
}

const anyGrill = (s: RoundState, ...phases: string[]) => s.grill.slots.some((g) => phases.includes(g.phase));
const plate = (s: RoundState) => s.plates[0];
const ovenBusy = (s: RoundState) => s.ovens.some((o) => o.phase !== 'empty');
const ok = (text: string, at: TutSpot): TutStep => ({ text, at, allow: null });

/** The whole fresh-dough pizza, practised on one customer: dough, sauce, cheese (when the level has it), topping, oven, serve. */
const FRESH_PIZZA: TutStep[] = [
    { text: 'tut.pizza.dough', at: 'dough', to: 'prep', allow: 'dough', done: (s) => s.pizzaPreps[0].hasBase || ovenBusy(s) },
    { text: 'tut.sauce.sauce', at: 'sauce', to: 'prep', allow: 'sauce', done: (s) => s.pizzaPreps[0].sauce || ovenBusy(s) },
    {
      text: 'tut.sauce.cheese', at: 'cheese', to: 'prep', allow: 'cheese',
      done: (s) => !s.spec.pizzaSteps.cheese || s.pizzaPreps[0].cheese || ovenBusy(s),
    },
    { text: 'tut.pizza.topping', at: 'pepperoni', to: 'prep', allow: 'pepperoni', done: (s) => s.pizzaPreps[0].toppings.includes('pepperoni') || ovenBusy(s) },
    { text: 'tut.pizza.oven', at: 'prep', to: 'oven0', allow: 'prep', done: ovenBusy },
    { text: 'tut.pizza.serve', waitText: 'tut.pizza.wait', at: 'oven0', to: 'customer0', allow: 'pizza', ready: (s) => s.ovens.some((o) => o.phase === 'done') },
  ];

export const TUTORIALS: Record<TutorialId, Tutorial> = {
  sauce: { title: 'intro.sauce.title', customers: [{ items: [{ kind: 'pizza', toppings: ['pepperoni'] }] }], steps: FRESH_PIZZA },
  cheese: { title: 'intro.cheese.title', customers: [{ items: [{ kind: 'pizza', toppings: ['pepperoni'] }] }], steps: FRESH_PIZZA },
  burger: {
    title: 'intro.howTo.title',
    customers: [{ items: [{ kind: 'burger', toppings: ['lettuce'] }] }],
    steps: [
      { text: 'tut.burger.patty', at: 'pattyBox', to: 'grill0', allow: 'pattyBox', done: (s) => anyGrill(s, 'side1', 'needFlip', 'side2', 'done') || plate(s).patty },
      { text: 'tut.burger.flip', waitText: 'tut.burger.wait', at: 'grillPatty', allow: 'grill', ready: (s) => anyGrill(s, 'needFlip'), done: (s) => anyGrill(s, 'side2', 'done') || plate(s).patty },
      { text: 'tut.burger.take', waitText: 'tut.burger.wait2', at: 'grillPatty', to: 'plate0', allow: 'grill', ready: (s) => anyGrill(s, 'done'), done: (s) => plate(s).patty },
      { text: 'tut.burger.bun', at: 'bun', to: 'plate0', allow: 'bun', done: (s) => plate(s).bun },
      { text: 'tut.burger.lettuce', at: 'lettuce', to: 'plate0', allow: 'lettuce', done: (s) => plate(s).toppings.includes('lettuce') },
      { text: 'tut.burger.serve', at: 'plate0', to: 'customer0', allow: 'plate' },
    ],
  },
  fries: {
    title: 'intro.fries.title',
    customers: [{ items: [{ kind: 'fries' }] }],
    steps: [
      { text: 'tut.fries.drop', at: 'potato', to: 'fryer', allow: 'potato', done: (s) => s.fryers[0].phase !== 'empty' },
      { text: 'tut.fries.serve', waitText: 'tut.fries.wait', at: 'fries', to: 'customer0', allow: 'fries', ready: (s) => s.fryers[0].phase === 'ready' },
    ],
  },
  chicken: {
    title: 'intro.chicken.title',
    customers: [{ items: [{ kind: 'chicken' }] }],
    steps: [
      { text: 'tut.chicken.drop', at: 'chickenTray', to: 'fryer', allow: 'chickenTray', done: (s) => s.fryers[0].phase !== 'empty' },
      { text: 'tut.chicken.serve', waitText: 'tut.chicken.wait', at: 'fries', to: 'customer0', allow: 'fries', ready: (s) => s.fryers[0].phase === 'ready' },
    ],
  },
  soda: {
    title: 'intro.soda.title',
    customers: [{ items: [{ kind: 'soda' }] }],
    steps: [
      { text: 'tut.soda.tap', at: 'soda', allow: 'soda', done: (s) => s.sodas.some((c) => c.phase !== 'empty') },
      { text: 'tut.soda.serve', waitText: 'tut.soda.wait', at: 'cup0', to: 'customer0', allow: 'cup', ready: (s) => s.sodas.some((c) => c.phase === 'full') },
      ok('tut.soda.multi', 'customer0'),
    ],
  },
  pizza: {
    title: 'intro.pizza.title',
    customers: [{ items: [{ kind: 'pizza', toppings: ['pepperoni'] }] }],
    steps: [
      { text: 'tut.pizza.dough', at: 'dough', to: 'prep', allow: 'dough', done: (s) => s.pizzaPreps[0].hasBase || ovenBusy(s) },
      { text: 'tut.pizza.topping', at: 'pepperoni', to: 'prep', allow: 'pepperoni', done: (s) => s.pizzaPreps[0].toppings.includes('pepperoni') || ovenBusy(s) },
      { text: 'tut.pizza.oven', at: 'prep', to: 'oven0', allow: 'prep', done: ovenBusy },
      { text: 'tut.pizza.serve', waitText: 'tut.pizza.wait', at: 'oven0', to: 'customer0', allow: 'pizza', ready: (s) => s.ovens.some((o) => o.phase === 'done') },
    ],
  },
  icecream: {
    title: 'intro.icecream.title',
    customers: [{ items: [{ kind: 'icecream', scoops: 2 }] }],
    steps: [
      { text: 'tut.ice.first', at: 'ice', allow: 'ice', done: (s) => s.ices[0].cone >= 1 },
      { text: 'tut.ice.more', at: 'ice', allow: 'ice', done: (s) => s.ices[0].cone >= 2 },
      { text: 'tut.ice.serve', at: 'cone0', to: 'customer0', allow: 'cone' },
    ],
  },
  special: {
    title: 'tut.special.title',
    customers: [
      { items: [{ kind: 'burger', toppings: [] }], type: 'impatient' },
      { items: [{ kind: 'soda' }, { kind: 'soda' }, { kind: 'soda' }], type: 'bigOrder' },
    ],
    steps: [ok('tut.special.impatient', 'customer0'), ok('tut.special.big', 'customer1')],
  },
  grill: { title: 'tut.grill.title', customers: [], steps: [ok('tut.grill.body', 'grill')] },
  plate2: {
    title: 'tut.plate2.title',
    customers: [],
    steps: [ok('tut.plate2.body', 'plate1')],
  },
  soda2: { title: 'tut.soda2.title', customers: [], steps: [ok('tut.soda2.body', 'cup1')] },
  oven2: { title: 'tut.oven2.title', customers: [], steps: [ok('tut.oven2.body', 'oven1')] },
  pizza2: { title: 'tut.pizza2.title', customers: [], steps: [ok('tut.pizza2.body', 'prep1')] },
  ice2: { title: 'tut.ice2.title', customers: [], steps: [ok('tut.ice2.body', 'cone1')] },
  fryer2: { title: 'tut.fryer2.title', customers: [], steps: [ok('tut.fryer2.body', 'fryer1')] },
  counter: { title: 'tut.counter.title', customers: [], steps: [ok('tut.counter.body', 'counter')] },
};

/** Tutorials this round should show first, in order: new food, special customers, new equipment. */
export function pendingTutorials(seen: readonly string[], spec: LevelSpec, stats: KitchenStats): TutorialId[] {
  const has: Record<TutorialId, boolean> = {
    burger: spec.menu.includes('burger'), fries: spec.menu.includes('fries'), soda: spec.menu.includes('soda'),
    pizza: spec.menu.includes('pizza'), icecream: spec.menu.includes('icecream'), chicken: spec.menu.includes('chicken'),
    special: spec.specialChance > 0,
    sauce: spec.menu.includes('pizza') && spec.pizzaSteps.sauce, cheese: spec.menu.includes('pizza') && spec.pizzaSteps.cheese,
    grill: stats.grillSlots > GRILL_SLOTS, plate2: stats.plates > 1, soda2: stats.sodaCups > 1,
    oven2: stats.ovens > 1, pizza2: stats.pizzaBoards > 1, ice2: stats.iceMachines > 1, fryer2: stats.fryers > 1, counter: stats.customerSlots > CUSTOMER_SLOTS,
  };
  return TUTORIAL_IDS.filter((id) => has[id] && !seen.includes(id));
}

/** Tutorials a finished practice round counts as seen: the sauce round also teaches cheese where cheese is on. */
export function tutorialsLearned(id: TutorialId, spec: LevelSpec): TutorialId[] {
  return id === 'sauce' && spec.pizzaSteps.cheese ? ['sauce', 'cheese'] : [id];
}

/** For saves from before tutorials: what the player has clearly already learned. */
export function seenFromProgress(p: { stars: Record<number, Stars>; upgrades: Partial<Record<UpgradeId, number>> }): TutorialId[] {
  const best = Math.max(0, ...Object.entries(p.stars).filter(([, v]) => v > 0).map(([k]) => Number(k)));
  const out: TutorialId[] = FOODS.filter((f: MenuId) => best >= MENU_UNLOCK[f]);
  if (best >= SPECIAL_FROM_LEVEL) out.push('special');
  const stats = kitchenStats(p.upgrades);
  const spec = { menu: [], specialChance: 0 } as unknown as LevelSpec;
  for (const id of pendingTutorials([], spec, stats)) out.push(id);
  return out;
}

/** The step the player is on, or null when the tutorial is finished. `acked` counts closed info steps. */
export function currentStep(tut: Tutorial, s: RoundState, acked = 0): TutStep | null {
  const served = tut.customers.length > 0 && s.slots.every((c) => c === null);
  let infos = 0;
  for (const step of tut.steps) {
    if (step.allow === null) {
      if (infos++ < acked) continue;
      return step;
    }
    if (served || step.done?.(s)) continue;
    return step;
  }
  return null;
}

/** A round set up for a tutorial: no customers but the practice ones. */
export function tutorialRound(id: TutorialId, level: number, stats: KitchenStats, seed: number, spec?: LevelSpec): RoundState {
  const s = createRound(level, stats, seed, { spec, scored: false });
  TUTORIALS[id].customers.forEach((c, slot) => {
    const patience = s.spec.patienceSec;
    const customer: Customer = {
      id: s.nextCustomerId++, type: c.type ?? 'normal', order: createOrder(c.items),
      patienceMax: patience, patienceLeft: patience, tipMult: 1,
    };
    s.slots[slot] = customer;
  });
  return s;
}

/** Practice time: food cooks but never burns; the clock, patience and new customers wait. */
export function practiceTick(s: RoundState, dt: number): void {
  const calm: KitchenStats = { ...s.stats, grillBurnSec: Infinity, ovenBurnSec: Infinity };
  const d = Math.max(0, dt);
  grillTick(s.grill, d, calm);
  for (const f of s.fryers) fryerTick(f, d, calm);
  for (const x of s.sodas) sodaTick(x, d, calm);
  for (const o of s.ovens) ovenTick(o, d, calm);
  for (const m of s.ices) iceTick(m, d);
}
