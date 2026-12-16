import { describe, expect, it } from 'vitest';
import { branchDish } from '../../../src/core/branch/data';
import { SHOW_SECONDS } from '../../../src/core/branch/isekai/bossNumbers';
import { PHASE_SEC } from '../../../src/core/branch/isekai/show';
import {
  addToPlate, createKitchen, defaultBranchStats, load, moorBoss, roundStars, serve, tickKitchen, type Kitchen, type KitchenEvent, type Order,
} from '../../../src/core/branch/kitchen';
import { branchLevelSpec } from '../../../src/core/branch/levels';

const TICK = 0.05;
/** A boss level of the inn, the boss already at the counter. */
const opened = (level: number, seed = 1): Kitchen => {
  const k = createKitchen(branchLevelSpec('isekai', level), defaultBranchStats(), seed);
  moorBoss(k);
  return k;
};
const run = (k: Kitchen, sec: number): KitchenEvent[] => {
  const ev: KitchenEvent[] = [];
  for (let i = 0; i < Math.round(sec / TICK); i++) ev.push(...tickKitchen(k, TICK));
  return ev;
};
/** Plate up and hand over `dish`. */
const give = (k: Kitchen, o: Order, dish = o.dishes[0]): KitchenEvent[] => {
  k.plates[0].parts = [];
  for (const p of branchDish('isekai', dish).parts) addToPlate(k, 0, p);
  return serve(k, 0, o.id);
};
const hungry = (k: Kitchen): Order[] => k.orders.filter((o) => o.dishes.length > 0);
const shows = (ev: KitchenEvent[]): string[] => ev.flatMap((e) => (e.type === 'show' ? [e.what] : []));
const starsAtEnd = (ev: KitchenEvent[]): number | undefined => ev.flatMap((e) => (e.type === 'end' ? [e.stars] : []))[0];

describe('a show, whoever the boss is', () => {
  it('has his own people only: no customers, no critic', () => {
    for (let level = 10; level <= 80; level += 10) {
      const k = opened(level);
      expect(k.criticAt).toBeNull();
      run(k, 40);
      expect(k.orders.every((o) => o.kind === 'boss' && o.cast && o.who.startsWith('br_isekai_boss_'))).toBe(true);
    }
  });

  it('somebody who waits too long keeps the dish and the seat, and the combo drops', () => {
    const k = opened(10);
    const [o] = k.orders;
    k.combo = 5;
    o.patience = 0.01;
    const ev = run(k, TICK);
    expect(ev).toContainEqual({ type: 'bossHungry', orderId: o.id });
    expect(k.orders).toContain(o);
    expect(o).toMatchObject({ dishes: ['guild_ramen'], patience: o.patienceMax });
    expect([k.combo, k.lost]).toEqual([0, 0]);
  });

  it('a phase change stops the clock and the stoves', () => {
    const k = opened(10);
    load(k, 'dragon', 0, 'raw_meat');
    run(k, 1);
    give(k, k.orders[0]);
    const { time } = k;
    const cooked = k.stations.dragon[0].t;
    run(k, PHASE_SEC - 2 * TICK);
    expect([k.time, k.stations.dragon[0].t]).toEqual([time, cooked]);
    run(k, 1);
    expect(k.time).toBeGreaterThan(time + 0.5);
    expect(k.stations.dragon[0].t).toBeGreaterThan(cooked + 0.5);
  });

  it('the clock cannot run out in the middle of a phase change', () => {
    const k = opened(10);
    run(k, 1);
    k.time = k.seconds - 0.2;
    give(k, k.orders[0]);
    run(k, PHASE_SEC - 2 * TICK);
    expect(k.ended).toBe(false);
    expect(starsAtEnd(run(k, 1))).toBe(0);
  });

  it('somebody who is full takes nothing more: no fine, and the plate stays', () => {
    const k = opened(10);
    k.coins = 100;
    const [o] = k.orders;
    give(k, o);
    const { coins } = k;
    expect(give(k, o, 'guild_ramen')).toEqual([]);
    expect(k.plates[0].parts).toHaveLength(4);
    expect(k.coins).toBe(coins);
    run(k, PHASE_SEC + 0.5);
    give(k, k.orders[0]);
    expect(give(k, k.orders[0], 'guild_ramen')).toEqual([]);
  });

  it('time out with anybody hungry: no star, however many coins', () => {
    const k = opened(10);
    k.coins = 1e6;
    expect(starsAtEnd(run(k, k.seconds + 1))).toBe(0);
    expect(roundStars(k)).toBe(0);
  });

  it('one star for serving everybody, two and three for the coins', () => {
    const k = opened(10);
    k.boss!.phase = 'full';
    const at = (coins: number): number => roundStars(Object.assign(k, { coins }));
    expect([0, k.target - 1, k.target, k.target * 1.5 - 1, k.target * 1.5].map(at)).toEqual([1, 1, 2, 2, 3]);
  });

  it('lasts as long as its own number says', () => {
    expect(opened(10).seconds).toBe(SHOW_SECONDS.ninja[0]);
    expect(branchLevelSpec('isekai', 9).seconds).toBe(60);
  });
});

describe('the ninja', () => {
  it('everybody orders ramen, which is open by his first level', () => {
    expect(branchLevelSpec('isekai', 10).menu).toContain('guild_ramen');
    const k = opened(50);
    expect(k.orders.map((o) => o.dishes)).toEqual([['guild_ramen']]);
  });

  it('one, then three, then five of him: nine dishes fill him up and the round is over', () => {
    const k = opened(10);
    const bodies: number[] = [];
    const ev: KitchenEvent[] = [];
    for (let phase = 1; phase <= 3; phase++) {
      bodies.push(k.orders.length);
      expect(k.show!.phase).toBe(phase);
      expect(hungry(k)).toHaveLength(k.orders.length);
      expect(new Set(k.orders.map((o) => o.spot)).size).toBe(k.orders.length);
      for (const o of [...k.orders]) ev.push(...give(k, o));
      expect(k.orders.every((o) => o.cast!.full)).toBe(true);
      if (phase < 3) ev.push(...run(k, PHASE_SEC + TICK));
    }
    expect(bodies).toEqual([1, 3, 5]);
    expect(k.show).toMatchObject({ served: 9, total: 9 });
    expect(shows(ev)).toEqual(['phase', 'split', 'phase', 'split']);
    expect(ev.filter((e) => e.type === 'bossFull')).toHaveLength(1);
    ev.push(...run(k, 5));
    expect(starsAtEnd(ev)).toBeGreaterThanOrEqual(1);
    expect(k.time).toBeLessThan(k.seconds);
  });

  it('the fed ones sit until the phase is over; only he himself stays on', () => {
    const k = opened(10);
    const real = k.orders[0];
    give(k, real);
    run(k, PHASE_SEC + TICK);
    const clones = k.orders.filter((o) => o !== real);
    expect(clones.map((o) => o.cast!.role)).toEqual(['clone', 'clone']);
    give(k, clones[0]);
    run(k, 3);
    expect(k.orders).toContain(clones[0]);
    expect(clones[0].patience).toBe(clones[0].patienceMax);
    give(k, clones[1]);
    give(k, real);
    run(k, PHASE_SEC + TICK);
    expect(k.orders).toContain(real);
    expect(k.orders).not.toContain(clones[0]);
    expect(k.orders).not.toContain(clones[1]);
    expect(real).toMatchObject({ spot: 2, dishes: ['guild_ramen'], cast: { role: 'boss', full: false } });
  });
});

describe('the slime king', () => {
  it('comes alone first, then sends for two goblins, then stands as a man with four friends', () => {
    const k = opened(20);
    expect(k.orders).toHaveLength(1);
    expect(k.orders[0]).toMatchObject({ who: 'br_isekai_boss_slime', spot: 2, cast: { role: 'boss', full: false } });
    expect(k.spec.menu).toContain(k.orders[0].dishes[0]);

    const ev: KitchenEvent[] = [];
    ev.push(...give(k, k.orders[0]));
    expect(k.show).toMatchObject({ phase: 2, served: 1 });
    ev.push(...run(k, PHASE_SEC + TICK));

    const king = k.orders.find((o) => o.cast!.role === 'boss')!;
    const goblins = k.orders.filter((o) => o !== king);
    expect(goblins.map((o) => o.who).sort()).toEqual(['br_isekai_boss_crew_elder', 'br_isekai_boss_crew_goblin']);
    expect(king).toMatchObject({ dishes: [], cast: { role: 'boss', full: true } });
    expect(hungry(k)).toHaveLength(2);
    expect(new Set(goblins.map((o) => o.dishes[0])).size).toBe(2);

    for (const o of [...goblins]) ev.push(...give(k, o));
    ev.push(...run(k, PHASE_SEC + TICK));

    expect(k.show).toMatchObject({ phase: 3, served: 3, total: 8 });
    expect(k.orders).toHaveLength(5);
    expect(hungry(k)).toHaveLength(5);
    expect(new Set(k.orders.map((o) => o.dishes[0])).size).toBe(5);
    expect(new Set(k.orders.map((o) => o.spot)).size).toBe(5);
    expect(k.orders.filter((o) => o.cast!.role === 'crew').map((o) => o.who).sort()).toEqual([
      'br_isekai_boss_crew_mage', 'br_isekai_boss_crew_ogre', 'br_isekai_boss_crew_pink', 'br_isekai_boss_crew_shade',
    ]);
    expect(k.orders.some((o) => o.who.includes('goblin'))).toBe(false);

    for (const o of [...k.orders]) ev.push(...give(k, o));
    expect(k.show).toMatchObject({ served: 8, total: 8 });
    expect(ev.filter((e) => e.type === 'bossFull')).toHaveLength(1);
    ev.push(...run(k, 5));
    expect(starsAtEnd(ev)).toBeGreaterThanOrEqual(1);
    expect(k.time).toBeLessThan(k.seconds);
  });

  it('never orders the same dish twice in one phase, whatever the seed', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const k = opened(20, seed);
      for (let safety = 0; safety < 12; safety++) {
        const want = hungry(k).map((o) => o.dishes[0]);
        expect(new Set(want).size, `seed ${seed} phase ${k.show!.phase}`).toBe(want.length);
        if (want.length === 0) break;
        for (const o of hungry(k)) give(k, o);
        run(k, PHASE_SEC + TICK);
        if (k.boss!.phase === 'full') break;
      }
      expect(k.show).toMatchObject({ served: 8, total: 8 });
    }
  });

  it('the goblins stay seated while they eat, and are gone once the king stands as a man', () => {
    const k = opened(20);
    give(k, k.orders[0]);
    run(k, PHASE_SEC + TICK);
    const [g1] = k.orders.filter((o) => o.cast!.role !== 'boss');
    give(k, g1);
    run(k, 3);
    expect(k.orders).toContain(g1);
    expect(g1.cast!.full).toBe(true);
    const [g2] = k.orders.filter((o) => o.cast!.role !== 'boss' && o !== g1);
    give(k, g2);
    run(k, PHASE_SEC + TICK);
    expect(k.orders).not.toContain(g1);
    expect(k.orders).not.toContain(g2);
    expect(k.show!.phase).toBe(3);
  });
});
