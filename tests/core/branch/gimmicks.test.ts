import { describe, expect, it } from 'vitest';
import { branchDish } from '../../../src/core/branch/data';
import {
  boatAt, DRIFT_END_X, DRIFT_START_X, DRIFT_TRAIN_GAP, DRIFT_TRAVEL_MULT, HOT_SEC, HOT_TIP, VIP_CRITIC, VIP_FINE, VIP_PATIENCE, VIP_PRICE, WAVE_FROM, WAVE_TO, WAVE_WARN_SEC,
} from '../../../src/core/branch/gimmicks';
import {
  addToPlate, createKitchen, CRITIC_CHANCE, defaultBranchStats, load, newOrder, serve, tickKitchen, trash, type Kitchen, type KitchenEvent, type Order,
} from '../../../src/core/branch/kitchen';
import { branchLevelSpec } from '../../../src/core/branch/levels';
import type { BranchId } from '../../../src/core/branch/data';

const run = (k: Kitchen, sec: number): KitchenEvent[] => { const ev: KitchenEvent[] = []; for (let t = 0; t < sec - 1e-9; t += 0.05) ev.push(...tickKitchen(k, 0.05)); return ev; };
const quiet = (b: BranchId, level = 1, seed = 1) => { const k = createKitchen(branchLevelSpec(b, level), defaultBranchStats(), seed); k.nextSpawnIn = 1e9; return k; };
const plate = (k: Kitchen, i: number, dish: string) => { for (const p of branchDish(k.spec.branch, dish).parts) expect(addToPlate(k, i, p)).toBe(true); };

/** Puts `o` in `mate`'s boat. */
const aboard = (o: Order, mate: Order): Order => { o.boat = mate.boat; return o; };

describe('beach wave', () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8])('seed %i: warning 2 s before, 3-4 quick orders between 40%% and 60%%', (seed) => {
    const k = quiet('beach', 5, seed);
    const g = k.gimmick;
    if (g.kind !== 'wave') throw new Error('no wave');
    expect(g.at).toBeGreaterThanOrEqual(k.seconds * WAVE_FROM);
    expect(g.at).toBeLessThanOrEqual(k.seconds * WAVE_TO);
    let soonAt = -1, waveAt = -1;
    for (let t = 0; t < k.seconds; t += 0.05) {
      for (const e of tickKitchen(k, 0.05)) {
        if (e.type === 'waveSoon') soonAt = k.time;
        if (e.type === 'wave') waveAt = k.time;
      }
      if (waveAt >= 0) break;
    }
    expect(waveAt - soonAt).toBeCloseTo(WAVE_WARN_SEC, 1);
    const wave = k.orders.filter((o) => o.wave);
    expect(wave.length).toBeGreaterThanOrEqual(3);
    expect(wave.length).toBeLessThanOrEqual(4);
    for (const o of wave) for (const d of o.dishes) {
      expect(branchDish('beach', d).quick).toBe(true);
      expect(k.spec.menu).toContain(d);
    }
  });
});

describe('kyoto hot', () => {
  it(`served within ${HOT_SEC} s: +50% tip and a hotTip event; after it, nothing`, () => {
    const k = quiet('kyoto', 3);
    const o = newOrder(k, 0, 'normal', ['shoyu_ramen']);
    plate(k, 0, 'shoyu_ramen');
    expect(k.plates[0].hotLeft).toBeCloseTo(HOT_SEC);
    run(k, HOT_SEC - 0.1);
    const ev = serve(k, 0, o.id);
    const tip = ev.find((e) => e.type === 'hotTip');
    expect(tip).toMatchObject({ coins: Math.round(branchDish('kyoto', 'shoyu_ramen').price * HOT_TIP) });

    const k2 = quiet('kyoto', 3);
    const o2 = newOrder(k2, 0, 'normal', ['shoyu_ramen']);
    plate(k2, 0, 'shoyu_ramen');
    run(k2, HOT_SEC + 0.1);
    expect(k2.plates[0].hotLeft).toBeNull();
    expect(serve(k2, 0, o2.id).some((e) => e.type === 'hotTip')).toBe(false);
  });

  it('a cold dish has no steam', () => {
    const k = quiet('kyoto', 3);
    plate(k, 0, 'matcha');
    expect(k.plates[0].hotLeft).toBeNull();
  });
});

describe('rooftop VIP', () => {
  it('prices ×1.5, patience ×0.9, critic chance doubled', () => {
    const roof = quiet('rooftop', 3);
    const beach = quiet('beach', 3);
    const o = newOrder(roof, 0, 'normal', ['blue_mocktail']);
    const ob = newOrder(beach, 0, 'normal', ['mango_smoothie']); // same 2 parts
    expect(o.patienceMax).toBeCloseTo(ob.patienceMax * VIP_PATIENCE * (roof.spec.patienceSec / beach.spec.patienceSec));
    plate(roof, 0, 'blue_mocktail');
    const paid = serve(roof, 0, o.id).find((e) => e.type === 'paid') as { coins: number };
    expect(paid.coins).toBeGreaterThanOrEqual(Math.round(branchDish('rooftop', 'blue_mocktail').price * VIP_PRICE));
    expect(VIP_CRITIC).toBe(2);
    // over many seeds about twice the main chance (capped at 1)
    let n = 0;
    for (let s = 0; s < 400; s++) if (createKitchen(branchLevelSpec('rooftop', 21), defaultBranchStats(), s).criticAt !== null) n++;
    expect(n / 400).toBeGreaterThan(Math.min(1, CRITIC_CHANCE * VIP_CRITIC) - 0.08);
  });

  it('trashing a burnt part costs VIP_FINE; a wrong serve too', () => {
    const k = quiet('rooftop', 3);
    k.coins = 100;
    load(k, 'steak_grill', 0, 'wagyu_raw');
    run(k, 4 + 5.1);
    expect(k.stations.steak_grill[0].phase).toBe('burnt');
    expect(trash(k, 'steak_grill', 0)).toBe(true);
    expect(k.coins).toBe(100 - VIP_FINE);
    const o = newOrder(k, 0, 'normal', ['blue_mocktail']);
    plate(k, 0, 'wagyu_steak');
    expect(serve(k, 0, o.id).map((e) => e.type)).toEqual(['fine']);
    expect(k.coins).toBe(100 - 2 * VIP_FINE);
  });
});

describe('amphawa boats', () => {
  it('x starts off the left edge, only goes up (left to right) at one steady speed; past the right edge the order leaves', () => {
    const k = quiet('amphawa', 3);
    const o = newOrder(k, 0, 'normal', ['moo_satay']);
    expect(o.x).toBe(DRIFT_START_X);
    expect(o.x).toBeLessThan(0);
    const travel = k.spec.patienceSec * k.stats.patienceMult * DRIFT_TRAVEL_MULT;
    let prev = o.x, firstStep = 0, lastStep = 0;
    let left = false;
    for (let t = 0; t < travel + 2 && !left; t += 0.1) {
      const ev = tickKitchen(k, 0.1);
      if (ev.some((e) => e.type === 'left' && e.orderId === o.id)) { left = true; break; }
      const step = o.x - prev;
      expect(step).toBeGreaterThan(0);
      if (!firstStep) firstStep = step;
      lastStep = step;
      prev = o.x;
    }
    expect(left).toBe(true);
    expect(lastStep).toBeCloseTo(firstStep, 6); // steady speed: no hurrying up as patience falls
    expect(prev).toBeGreaterThan(1080);
    expect(boatAt(k, o.id)).toBeNull();
  });

  it('a solo boat pays as soon as its one customer is served in full', () => {
    const k = quiet('amphawa', 3);
    const o = newOrder(k, 0, 'normal', ['moo_satay']);
    plate(k, 0, 'moo_satay');
    expect(serve(k, 0, o.id).map((e) => e.type)).toEqual(['served', 'paid']);
    expect(k.orders).toHaveLength(0);
    expect(k.coins).toBeGreaterThan(0);
  });

  it('a tour boat: a served dish leaves the order at once, but coins wait until everyone aboard is served', () => {
    const k = quiet('amphawa', 3);
    const o1 = newOrder(k, 0, 'normal', ['moo_satay', 'hoi_klang_pao']);
    const o2 = aboard(newOrder(k, 1, 'normal', ['lod_chong']), o1);
    plate(k, 0, 'moo_satay');
    expect(serve(k, 0, o1.id).map((e) => e.type)).toEqual(['served']);
    expect(o1.dishes).toEqual(['hoi_klang_pao']); // the served dish is gone from what he still wants
    expect(k.coins).toBe(0);
    plate(k, 0, 'hoi_klang_pao');
    expect(serve(k, 0, o1.id).map((e) => e.type)).toEqual(['served']);
    expect(o1.dishes).toEqual([]); // his side is complete...
    expect(k.coins).toBe(0); // ...but nothing is paid while his boatmate still wants food
    expect(k.orders).toContain(o1);
    const held = o1.held!;
    expect(held).toBeGreaterThan(0);
    plate(k, 0, 'lod_chong');
    const ev = serve(k, 0, o2.id);
    expect(ev.map((e) => e.type)).toEqual(['served', 'paid', 'paid']);
    expect(ev[1]).toMatchObject({ type: 'paid', orderId: o1.id, coins: held });
    expect(k.coins).toBe(held + (ev[2] as { coins: number }).coins);
    expect(k.orders).toHaveLength(0);
    expect(k.combo).toBe(2);
  });

  it('the boat leaves incomplete: only the customer served in full is paid', () => {
    const k = quiet('amphawa', 3);
    const o1 = newOrder(k, 0, 'normal', ['moo_satay']);
    const o2 = aboard(newOrder(k, 1, 'normal', ['hoi_klang_pao']), o1);
    plate(k, 0, 'moo_satay');
    serve(k, 0, o1.id);
    const held = o1.held!;
    o2.x = DRIFT_END_X + 10;
    const ev = tickKitchen(k, 1);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'paid', orderId: o1.id, coins: held }));
    expect(ev).toContainEqual(expect.objectContaining({ type: 'left', orderId: o2.id }));
    expect(k.coins).toBe(held);
    expect(k.lost).toBe(1);
    expect(k.orders).toHaveLength(0);
  });

  it('a served-in-full customer whose boat drifts off first is paid, not lost', () => {
    const k = quiet('amphawa', 3);
    const o1 = newOrder(k, 0, 'normal', ['moo_satay']);
    const o2 = aboard(newOrder(k, 1, 'normal', ['hoi_klang_pao']), o1);
    plate(k, 0, 'moo_satay');
    serve(k, 0, o1.id);
    const held = o1.held!;
    o1.x = DRIFT_END_X + 10;
    const ev = tickKitchen(k, 1);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'paid', orderId: o1.id, coins: held }));
    expect(ev.some((e) => e.type === 'left' && e.orderId === o1.id)).toBe(false);
    expect(k.lost).toBe(0);
    expect(k.orders).toEqual([o2]);
  });

  it('the round ending pays held-complete boat customers', () => {
    const k = quiet('amphawa', 3);
    const o1 = newOrder(k, 0, 'normal', ['moo_satay']);
    aboard(newOrder(k, 1, 'normal', ['hoi_klang_pao']), o1);
    plate(k, 0, 'moo_satay');
    serve(k, 0, o1.id);
    const held = o1.held!;
    k.time = k.seconds - 0.01;
    const ev = run(k, 0.2);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'paid', orderId: o1.id, coins: held }));
    expect(ev[ev.length - 1]).toMatchObject({ type: 'end', coins: held });
    expect(k.coins).toBe(held);
  });

  it('every boat paddles at the same steady speed, so gaps and arrival order never change', () => {
    const k = quiet('amphawa', 3);
    const ahead = newOrder(k, 0, 'normal', ['moo_satay']);
    ahead.patienceMax = ahead.patience = 9999; // patience differs...
    const behind = newOrder(k, 1, 'normal', ['moo_satay']);
    behind.patienceMax = behind.patience = 6; // ...but speed does not
    ahead.x = 400;
    behind.x = ahead.x - DRIFT_TRAIN_GAP - 60;
    let prevBehind = behind.x;
    for (let t = 0; t < 8; t += 0.1) {
      tickKitchen(k, 0.1);
      expect(behind.x).toBeGreaterThanOrEqual(prevBehind); // never sails backward
      expect(ahead.x - behind.x).toBeGreaterThanOrEqual(DRIFT_TRAIN_GAP - 1e-9); // never passes
      prevBehind = behind.x;
    }
    // both covered exactly the same distance: one speed for every boat
    expect(behind.x - (400 - DRIFT_TRAIN_GAP - 60)).toBeCloseTo(ahead.x - 400, 6);
    expect(k.orders).toContain(behind);
    expect(behind.x).toBeLessThan(ahead.x);
  });

  it('a serve to a boat that has left is refused and the plate stays', () => {
    const k = quiet('amphawa', 3);
    const o = newOrder(k, 0, 'normal', ['moo_satay']);
    expect(boatAt(k, o.id)).toBe(o.x);
    run(k, k.spec.patienceSec * k.stats.patienceMult * DRIFT_TRAVEL_MULT + 1);
    plate(k, 0, 'moo_satay');
    expect(serve(k, 0, o.id)).toEqual([]);
    expect(k.plates[0].parts).toHaveLength(2);
  });
});
