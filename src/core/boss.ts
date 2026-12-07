import { PATIENCE_PER_EXTRA_ITEM } from './config';
import { createCritic, makeItem, oddDishes, type Customer } from './customers';
import type { LevelSpec } from './levels';
import { createOrder } from './order';
import { pick, randInt, type Rng } from './rng';
import type { OrderItem, VegTopping } from './types';

/**
 * Boss levels, every tenth level: one big customer stands at the counter all round and eats course
 * after course. Fill him up before time runs out to pass.
 * - sumo: two loaded burgers a course, takes his time,
 * - eater: one dish at a time, fast,
 * - influencer: every course she eats brings a short rush of fans,
 * - rival chef: odd dishes like the critic's; a late one and he takes a customer away.
 */
export const BOSS_KINDS = ['sumo', 'eater', 'influencer', 'rival'] as const;
export type BossKind = (typeof BOSS_KINDS)[number];

export const BOSS_EVERY = 10;
/** A boss round is longer than the usual 45 s. */
export const BOSS_SECONDS = 75;
/** The level's coin target is multiplied by this for the longer round. */
export const BOSS_TARGET = 1.5;
/** A course pays this many times what the same dishes would. */
export const BOSS_PAY = 2;
/** Full at last: a bonus of this share of the target. */
export const BOSS_BONUS = 0.25;
/** Time between ordinary customers is multiplied by this while the boss is in. */
export const BOSS_SPAWN = 1.4;
/** The influencer's fans rush in for this long after each course. */
export const FAN_SEC = 5;

export const BOSS_COURSES: Record<BossKind, number> = { sumo: 4, eater: 10, influencer: 6, rival: 5 };
/** Never more courses than this, however many times the bosses come round. */
export const BOSS_MAX_COURSES: Record<BossKind, number> = { sumo: 5, eater: 13, influencer: 9, rival: 8 };
/** Each time round a course has a little less patience, at most this many times. */
const PATIENCE_LOOPS = 2;
/** Patience for a course, as a share of the level's. */
const BOSS_PATIENCE: Record<BossKind, number> = { sumo: 1.8, eater: 0.55, influencer: 1, rival: 1.1 };

/** Which boss a level has, if any. */
export function bossKind(level: number): BossKind | null {
  if (level < BOSS_EVERY || level % BOSS_EVERY !== 0) return null;
  return BOSS_KINDS[(level / BOSS_EVERY - 1) % BOSS_KINDS.length];
}

/** How many times the four bosses have come round before this level (0 for 10-40). */
export function bossLoop(level: number): number {
  return Math.floor((level - BOSS_EVERY) / (BOSS_EVERY * BOSS_KINDS.length));
}

/** Courses to fill the boss up: one more each time round. */
export function bossCourses(kind: BossKind, level: number): number {
  return Math.min(BOSS_COURSES[kind] + bossLoop(level), BOSS_MAX_COURSES[kind]);
}

/** A level's coin target, the longer boss round included. */
export function targetFor(spec: LevelSpec): number {
  return bossKind(spec.level) ? Math.round((spec.targetCoins * BOSS_TARGET) / 5) * 5 : spec.targetCoins;
}

/** The boss in a round: courses still to go, and where he stands. */
export interface BossState { kind: BossKind; total: number; left: number; slot: number; phase: 'coming' | 'here' | 'full' }

const VEG: VegTopping[] = ['lettuce', 'onion', 'tomato'];

function courseItems(kind: BossKind, spec: LevelSpec, rng: Rng): OrderItem[] {
  switch (kind) {
    case 'sumo': {
      const toppings = VEG.slice(0, Math.min(2, spec.maxToppings)).sort();
      return [{ kind: 'burger', toppings }, { kind: 'burger', toppings: [...toppings] }];
    }
    case 'eater': return [makeItem(pick(rng, spec.menu), spec, rng)];
    case 'influencer': return Array.from({ length: randInt(rng, 1, 2) }, () => makeItem(pick(rng, spec.menu), spec, rng));
    case 'rival': return oddDishes(spec).length > 0 ? createCritic(0, spec, rng, 1).order.items : [makeItem('burger', spec, rng)];
  }
}

/** Put the boss's next course up, with fresh patience (a little less each time the bosses come round). */
export function nextCourse(c: Customer, spec: LevelSpec, rng: Rng, patienceMult: number): void {
  const kind = c.boss!;
  const items = courseItems(kind, spec, rng);
  c.order = createOrder(items);
  c.patienceMax = spec.patienceSec * BOSS_PATIENCE[kind] * patienceMult * (1 + PATIENCE_PER_EXTRA_ITEM * (items.length - 1)) * 0.9 ** Math.min(bossLoop(spec.level), PATIENCE_LOOPS);
  c.patienceLeft = c.patienceMax;
}

export function createBoss(id: number, kind: BossKind, spec: LevelSpec, rng: Rng, patienceMult: number): Customer {
  const c: Customer = { id, type: 'boss', boss: kind, order: createOrder([]), patienceMax: 1, patienceLeft: 1, tipMult: 1 };
  nextCourse(c, spec, rng, patienceMult);
  return c;
}
