import { describe, expect, it } from 'vitest';
import { BOSS_SECONDS } from '../../../src/core/boss';
import { branchDish, ICE } from '../../../src/core/branch/data';
import {
  abandonRound, addToPlate, branchBossCourses, binPlate, createKitchen, CRITIC_FINE, defaultBranchStats, load, plateDish, plateRuined, roundStars, serve, take,
  tickKitchen, trash, type Kitchen, type Order,
} from '../../../src/core/branch/kitchen';
import { BRANCH_PAY_MULT, branchLevelSpec } from '../../../src/core/branch/levels';

const run = (k: Kitchen, sec: number) => { const ev = []; for (let t = 0; t < sec - 1e-9; t += 0.05) ev.push(...tickKitchen(k, 0.05)); return ev; };
/** A kitchen with no customers coming (for station timing). */
const quiet = (level = 1, b: 'beach' | 'kyoto' | 'rooftop' | 'amphawa' = 'beach') => {
  const k = createKitchen(branchLevelSpec(b, level), defaultBranchStats(), 1);
  k.nextSpawnIn = 1e9;
  if (k.gimmick.kind === 'wave') k.gimmick.done = true;
  return k;
};
const order = (k: Kitchen, dishes: string[], extra: Partial<Order> = {}): Order => {
  const o: Order = { id: 900 + k.orders.length, boat: 900 + k.orders.length, who: 'x', dishes: [...dishes], all: [...dishes], patience: 30, patienceMax: 30, kind: 'normal', coursesLeft: 0, x: 0, spot: k.orders.length, ...extra };
  k.orders.push(o);
  return o;
};
const fill = (k: Kitchen, plate: number, parts: readonly string[]) => { for (const p of parts) expect(addToPlate(k, plate, p)).toBe(true); };

describe('stations', () => {
  it('grill: no flipping; ready after its time, then burns', () => {
    const k = quiet();
    expect(load(k, 'grill', 0, 'shrimp_raw')).toBe(true);
    expect(load(k, 'grill', 0, 'shrimp_raw')).toBe(false);
    expect(load(k, 'grill', 1, 'mango')).toBe(false); // not a grill input
    run(k, 3.9);
    expect(take(k, 'grill', 0)).toBeNull();
    run(k, 0.15);
    expect(k.stations.grill[0].phase).toBe('ready');
    run(k, 5.1);
    expect(k.stations.grill[0].phase).toBe('burnt');
    expect(trash(k, 'grill', 0)).toBe(true);
    expect(k.stations.grill[0].phase).toBe('empty');

    load(k, 'grill', 0, 'squid_raw');
    run(k, 4.05);
    expect(take(k, 'grill', 0)).toBe('grilled_squid');
    expect(k.stations.grill[0].phase).toBe('empty');
  });

  it('batch: one load gives 3 portions', () => {
    const k = quiet(1);
    expect(load(k, 'fryer', 0, 'fries_raw')).toBe(true);
    run(k, 5);
    expect(k.stations.fryer[0]).toMatchObject({ phase: 'ready', portions: 3 });
    expect([take(k, 'fryer', 0), take(k, 'fryer', 0), take(k, 'fryer', 0), take(k, 'fryer', 0)]).toEqual(['fries', 'fries', 'fries', null]);
    expect(k.stations.fryer[0].phase).toBe('empty');
  });

  it('oven: ready, then burnt', () => {
    const k = quiet(1, 'rooftop');
    load(k, 'oven', 0, 'lobster_raw');
    run(k, 6);
    expect(k.stations.oven[0].phase).toBe('ready');
    run(k, 5.1);
    expect(k.stations.oven[0].phase).toBe('burnt');
  });

  it('fill: tapped, it fills by itself', () => {
    const k = quiet();
    expect(load(k, 'softserve', 0, 'softserve_vanilla')).toBe(true);
    run(k, 3);
    expect(take(k, 'softserve', 0)).toBe('softserve_vanilla');
  });

  it('blend: ice and one flavour in any order, then it blends the whole drink', () => {
    const k = quiet();
    expect(load(k, 'blender', 0, 'mango')).toBe(true);
    expect(k.stations.blender[0].phase).toBe('filling');
    expect(load(k, 'blender', 0, 'strawberry')).toBe(false); // one flavour only
    expect(load(k, 'blender', 0, 'shrimp_raw')).toBe(false);
    run(k, 5);
    expect(k.stations.blender[0].phase).toBe('filling'); // waits for the ice
    expect(load(k, 'blender', 0, ICE)).toBe(true);
    expect(k.stations.blender[0]).toMatchObject({ phase: 'cooking', part: 'mango_smoothie' });
    run(k, 3);
    expect(take(k, 'blender', 0)).toBe('mango_smoothie');
    expect(k.stations.blender[0].got).toEqual([]);
    expect(load(k, 'blender', 1, ICE)).toBe(true);
    expect(load(k, 'blender', 1, ICE)).toBe(false);
    expect(load(k, 'blender', 1, 'coconut')).toBe(true);
    run(k, 3);
    expect(take(k, 'blender', 1)).toBe('coconut_shake');
  });
});

describe('plates and serving', () => {
  it('a wrong part ruins the plate; it can only be binned and serving it is refused', () => {
    const k = quiet(1);
    const o = order(k, ['mango_smoothie']);
    fill(k, 0, ['fries']);
    expect(plateRuined(k, 0)).toBe(true);
    expect(addToPlate(k, 0, 'mango')).toBe(false);
    expect(serve(k, 0, o.id)).toEqual([]);
    expect(o.dishes).toEqual(['mango_smoothie']);
    binPlate(k, 0);
    expect(k.plates[0].parts).toEqual([]);
  });

  it('a part of a dish not yet on the menu ruins the plate too', () => {
    const k = quiet(1);
    fill(k, 0, ['softserve_vanilla']);
    expect(plateRuined(k, 0)).toBe(true);
  });

  it('parts in any order complete the dish', () => {
    const k = quiet(1);
    fill(k, 0, ['seafood_sauce', 'grilled_squid', 'grilled_shrimp']);
    expect(plateDish(k, 0)).toBe('grilled_seafood');
    expect(plateRuined(k, 0)).toBe(false);
  });

  it('a served order pays and the combo grows', () => {
    const k = quiet(1);
    const o1 = order(k, ['mango_smoothie']);
    fill(k, 0, ['mango_smoothie']);
    const ev = serve(k, 0, o1.id);
    expect(ev.map((e) => e.type)).toContain('paid');
    expect(k.coins).toBeGreaterThanOrEqual(branchDish('beach', 'mango_smoothie').price);
    expect(k.combo).toBe(1);
    expect(k.orders).toHaveLength(0);
    expect(k.plates[0].parts).toEqual([]);
    const o2 = order(k, ['mango_smoothie']);
    fill(k, 0, ['mango_smoothie']);
    serve(k, 0, o2.id);
    expect(k.combo).toBe(2);
  });

  it('a two-dish order pays once both are in', () => {
    const k = quiet(8);
    const o = order(k, ['mango_smoothie', 'strawberry_smoothie']);
    fill(k, 0, ['mango_smoothie']);
    expect(serve(k, 0, o.id).map((e) => e.type)).toEqual(['served']);
    expect(k.coins).toBe(0);
    fill(k, 0, ['strawberry_smoothie']);
    expect(serve(k, 0, o.id).map((e) => e.type)).toEqual(['served', 'paid']);
  });

  it('serving a dish the order does not want is refused', () => {
    const k = quiet(1);
    const o = order(k, ['strawberry_smoothie']);
    fill(k, 0, ['mango_smoothie']);
    expect(serve(k, 0, o.id)).toEqual([]);
    expect(plateDish(k, 0)).toBe('mango_smoothie');
  });

  it('patience runs out: left, and the combo resets (keeping comboKeep)', () => {
    const k = quiet(1);
    k.combo = 4;
    order(k, ['mango_smoothie'], { patience: 1, patienceMax: 1 });
    const ev = run(k, 1.2);
    expect(ev.map((e) => e.type)).toContain('left');
    expect(k.combo).toBe(0);
    expect(k.lost).toBe(1);
    const k2 = createKitchen(branchLevelSpec('beach', 1), { ...defaultBranchStats(), comboKeep: 0.5 }, 1);
    k2.nextSpawnIn = 1e9;
    k2.combo = 4;
    order(k2, ['mango_smoothie'], { patience: 1, patienceMax: 1 });
    run(k2, 1.2);
    expect(k2.combo).toBe(2);
  });

  it('critic: a wrong serve is fined', () => {
    const k = quiet(15);
    k.coins = 100;
    const o = order(k, ['strawberry_smoothie'], { kind: 'critic' });
    fill(k, 0, ['mango_smoothie']);
    const ev = serve(k, 0, o.id);
    expect(ev.map((e) => e.type)).toEqual(['fine']);
    expect(k.coins).toBe(100 - Math.round(branchDish('beach', 'mango_smoothie').price * CRITIC_FINE));
  });

  it('customers arrive over time and never more than the spots', () => {
    const k = createKitchen(branchLevelSpec('beach', 5), defaultBranchStats(), 7);
    if (k.gimmick.kind === 'wave') k.gimmick.done = true;
    const ev = run(k, 30);
    expect(ev.filter((e) => e.type === 'arrive').length).toBeGreaterThan(2);
    expect(k.orders.length).toBeLessThanOrEqual(4);
    for (const o of k.orders) for (const d of o.dishes) expect(branchLevelSpec('beach', 5).menu).toContain(d);
  });
});

describe('boss and the end', () => {
  it('boss courses come one after another, then the boss is full', () => {
    const k = createKitchen(branchLevelSpec('beach', 10), defaultBranchStats(), 3);
    expect(k.seconds).toBe(BOSS_SECONDS);
    run(k, 1.5);
    const boss = k.orders.find((o) => o.kind === 'boss')!;
    expect(boss).toBeTruthy();
    const total = branchBossCourses(k.spec.boss!, 10, k.spec.branch);
    expect(boss.coursesLeft).toBe(total);
    k.nextSpawnIn = 1e9;
    k.orders = [boss];
    for (let i = 0; i < total; i++) {
      expect(boss.dishes).toHaveLength(1);
      fill(k, 0, branchDish('beach', boss.dishes[0]).parts);
      const ev = serve(k, 0, boss.id);
      expect(ev.some((e) => e.type === (i === total - 1 ? 'bossFull' : 'course'))).toBe(true);
    }
    expect(k.orders).toHaveLength(0);
    k.time = k.seconds - 0.01;
    run(k, 0.1);
    expect(roundStars(k)).toBeGreaterThanOrEqual(1);
  });

  it('a boss level with the boss still hungry gives no stars', () => {
    const k = createKitchen(branchLevelSpec('beach', 10), defaultBranchStats(), 3);
    k.coins = 1e6;
    k.time = k.seconds;
    run(k, 0.1);
    expect(k.ended).toBe(true);
    expect(roundStars(k)).toBe(0);
  });

  it('branch stars: one at the target, two at 1.5x, three only with nobody lost', () => {
    const k = quiet(1);
    k.coins = k.target;
    k.lost = 1;
    expect(roundStars(k)).toBe(1);
    k.lost = 0;
    expect(roundStars(k)).toBe(1);
    k.coins = Math.ceil(k.target * 1.5);
    expect(roundStars(k)).toBe(3);
    k.lost = 1;
    expect(roundStars(k)).toBe(2);
    k.coins = k.target - 1;
    k.lost = 0;
    expect(roundStars(k)).toBe(0);
  });

  it('the round ends at its seconds with stars by the target', () => {
    const k = quiet(1);
    k.coins = k.target * 2;
    const ev = run(k, k.seconds + 0.1);
    expect(ev.some((e) => e.type === 'end')).toBe(true);
    expect(k.ended).toBe(true);
    expect(roundStars(k)).toBe(3);
    expect(tickKitchen(k, 0.1)).toEqual([]);
  });

  it('abandonRound ends it with no stars and no coins', () => {
    const k = quiet(1);
    k.coins = 999;
    abandonRound(k);
    expect(k.ended).toBe(true);
    expect(k.coins).toBe(0);
    expect(roundStars(k)).toBe(0);
    expect(tickKitchen(k, 0.1)).toEqual([]);
  });
});

describe('branch pay', () => {
  it('amphawa pays 10% more than the dish price, and its star target does not follow', () => {
    expect(BRANCH_PAY_MULT).toEqual({ beach: 1, kyoto: 1, rooftop: 1, amphawa: 1.1, isekai: 1 });
    const paid = (b: 'beach' | 'amphawa', kind: Order['kind'] = 'normal'): number => {
      const k = quiet(3, b);
      if (kind === 'boss') k.boss = { phase: 'here', total: 2 } as Kitchen['boss'];
      const dish = k.spec.menu[0];
      const o = order(k, [dish], { patience: 0, kind, coursesLeft: kind === 'boss' ? 2 : 0 });
      fill(k, 0, branchDish(b, dish).parts);
      serve(k, 0, o.id);
      return k.coins / branchDish(b, dish).price;
    };
    expect(paid('beach')).toBeCloseTo(1, 1);
    expect(paid('amphawa')).toBeCloseTo(1.1, 1);
    expect(paid('amphawa', 'boss')).toBeCloseTo(2.2, 1);
    expect([1, 12, 61].map((l) => branchLevelSpec('amphawa', l).targetCoins)).toEqual([205, 380, 460]);
  });
});
