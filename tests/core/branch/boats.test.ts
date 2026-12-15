import { describe, expect, it } from 'vitest';
import { dishesToGuide, guideStep, practiceOrder } from '../../../src/core/branch/guide';
import { DRIFT_END_X, DRIFT_START_X, driftRoom } from '../../../src/core/branch/gimmicks';
import { boatMates, createKitchen, defaultBranchStats, newOrder, tickKitchen, type Kitchen } from '../../../src/core/branch/kitchen';
import { branchLevelSpec } from '../../../src/core/branch/levels';

const amphawa = (level: number, seed = 1): Kitchen => createKitchen(branchLevelSpec('amphawa', level), defaultBranchStats(), seed);

describe('Amphawa boats', () => {
  it('a boat is whole from the moment it comes in: nobody joins one already on the water', () => {
    let tours = 0, solos = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const k = amphawa(12, seed);
      const crew = new Map<number, number>();
      while (!k.ended) {
        const before = new Set(crew.keys());
        const fresh = tickKitchen(k, 0.05).flatMap((e) => (e.type === 'arrive' ? [e.orderId] : []));
        for (const id of fresh) {
          const o = k.orders.find((x) => x.id === id)!;
          if (o.kind === 'boss') continue;
          expect(before.has(o.boat)).toBe(false);
          crew.set(o.boat, (crew.get(o.boat) ?? 0) + 1);
        }
        // everyone aboard is at the same place, all the way across
        for (const o of k.orders) for (const m of boatMates(k, o)) expect(m.x).toBe(o.x);
      }
      for (const n of crew.values()) {
        expect(n).toBeLessThanOrEqual(2);
        if (n === 2) tours++; else solos++;
      }
    }
    expect(tours).toBeGreaterThan(20);
    expect(solos).toBeGreaterThan(20);
  });

  it('a tour boat needs two customers of room behind it', () => {
    const k = amphawa(3);
    const a = newOrder(k, 0, 'normal', ['moo_satay']);
    a.x = DRIFT_START_X + 300;
    expect(driftRoom(k)).toBe(true);
    const b = newOrder(k, 1, 'normal', ['moo_satay']);
    Object.assign(b, { boat: a.boat, x: a.x });
    expect(driftRoom(k)).toBe(false);
  });

  it('both riders of an unserved tour boat leave together', () => {
    const k = amphawa(3);
    k.nextSpawnIn = 999;
    const a = newOrder(k, 0, 'normal', ['moo_satay']);
    const b = newOrder(k, 1, 'normal', ['moo_satay']);
    b.boat = a.boat;
    a.x = b.x = DRIFT_END_X - 0.1;
    expect(tickKitchen(k, 0.1).filter((e) => e.type === 'left')).toHaveLength(2);
    expect(k.lost).toBe(2);
  });
});

describe('Amphawa dessert corner', () => {
  it('the jar pours only coconut milk; lod chong waits in the dessert case from level 1', () => {
    const k = amphawa(1);
    expect(k.def.stations.find((s) => s.id === 'coconut_jar')!.makes).toEqual(['coconut_milk']);
    expect(k.stations.coconut_jar).toHaveLength(1);
    expect(k.stations.dessert_case[0]).toMatchObject({ part: 'lod_chong', phase: 'ready' });
  });

  it('khanom krok stays locked in the case until it is on the menu', () => {
    expect(amphawa(1).stations.dessert_case[1]).toMatchObject({ part: null, phase: 'empty' });
    expect(amphawa(3).stations.dessert_case[1].phase).toBe('empty');
    expect(amphawa(4).stations.dessert_case[1]).toMatchObject({ part: 'khanom_krok', phase: 'ready' });
  });

  it('the lod chong guide goes to the case and the jar, and shows once more to players who knew the old way', () => {
    expect(dishesToGuide(['lod_chong'], ['dish:lod_chong'])).toEqual(['lod_chong']);
    expect(dishesToGuide(['lod_chong'], ['dish2:lod_chong'])).toEqual([]);
    const k = amphawa(1);
    const o = practiceOrder(k, 'lod_chong');
    expect(guideStep(k, o.id)).toMatchObject({ text: 'branch.guide.take', at: { slot: { station: 'dessert_case', i: 0 } } });
  });
});
