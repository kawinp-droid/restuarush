import { describe, expect, it } from 'vitest';
import { BRANCHES, BRANCH_IDS, branchDish, branchPart, isPart, itemArt, potItems, stationOf, trayItems } from '../../../src/core/branch/data';

describe('branch data', () => {
  it('gates and prices come from the user docs', () => {
    expect(BRANCH_IDS.map((b) => [BRANCHES[b].unlockLevel, BRANCHES[b].cost]))
      .toEqual([[150, 120000], [200, 150000], [250, 200000], [300, 250000]]);
  });

  it.each(BRANCH_IDS)('%s has 9 dishes of 1-4 parts, all parts known', (b) => {
    const d = BRANCHES[b];
    expect(d.dishes).toHaveLength(9);
    for (const dish of d.dishes) {
      expect(dish.parts.length).toBeGreaterThanOrEqual(1);
      expect(dish.parts.length).toBeLessThanOrEqual(4);
      for (const p of dish.parts) expect(d.parts.some((x) => x.id === p)).toBe(true);
    }
  });

  it.each(BRANCH_IDS)('%s uses every ingredient picture (16) and every part has a source', (b) => {
    const d = BRANCHES[b];
    expect(d.parts).toHaveLength(16);
    for (const p of d.parts) {
      const fromStation = d.stations.some((s) => s.id === p.from && s.makes.includes(p.id));
      expect(p.from === 'tray' || p.from === 'pot' || fromStation).toBe(true);
      // a raw part that is only cooked further counts as used
      const used = d.dishes.some((x) => x.parts.includes(p.id)) || d.parts.some((x) => x.input === p.id);
      expect(used).toBe(true);
    }
  });

  it.each(BRANCH_IDS)('%s: 6 trays, every station input can be reached, every tray item is used', (b) => {
    const d = BRANCHES[b];
    expect(d.trays).toHaveLength(6);
    const reachable = new Set([...trayItems(b), ...potItems(b)]);
    for (const p of d.parts) {
      if (p.from === 'tray') expect(d.trays).toContain(p.id);
      if (p.input) expect(reachable.has(p.input)).toBe(true);
      const st = d.stations.find((s) => s.id === p.from);
      if (st && ['grill', 'oven', 'batch'].includes(st.kind)) expect(p.input).toBeTruthy();
    }
    for (const t of d.trays) expect(isPart(b, t) || d.parts.some((p) => p.input === t)).toBe(true);
  });

  it.each(BRANCH_IDS)('%s unlock order is a permutation of its dishes', (b) => {
    const d = BRANCHES[b];
    expect([...d.unlockOrder].sort()).toEqual(d.dishes.map((x) => x.id).sort());
    // the first three need at most two stations between them
    const st = new Set(d.unlockOrder.slice(0, 3).flatMap((id) => branchDish(b, id).parts.map((p) => stationOf(b, p))).filter((s) => s !== null));
    expect(st.size).toBeLessThanOrEqual(2);
  });

  it.each(BRANCH_IDS)('%s: no two dishes are the same multiset, stations have pictures 0-4', (b) => {
    const d = BRANCHES[b];
    const keys = d.dishes.map((x) => [...x.parts].sort().join('+'));
    expect(new Set(keys).size).toBe(keys.length);
    for (const s of d.stations) expect(s.pic).toBeGreaterThanOrEqual(0);
    expect(d.customers).toHaveLength(4);
  });

  it('gimmicks and dish flags', () => {
    expect(BRANCH_IDS.map((b) => BRANCHES[b].gimmick)).toEqual(['wave', 'hot', 'vip', 'drift']);
    expect(BRANCHES.beach.dishes.filter((x) => x.quick).length).toBeGreaterThanOrEqual(4);
    expect(BRANCHES.kyoto.dishes.filter((x) => x.hot).map((x) => x.id)).toEqual(expect.arrayContaining(['tonkotsu_ramen', 'yakitori', 'unadon', 'takoyaki']));
  });

  it('every item in hand has a picture', () => {
    expect(itemArt('beach', 'fish_battered')).toBe('br_beach_tray_2');
    expect(itemArt('rooftop', 'cake_mix')).toBe('br_rooftop_part_lava_cake');
    expect(itemArt('kyoto', 'dango')).toBe('br_kyoto_part_dango');
  });

  it('lookups throw on unknown ids', () => {
    expect(() => branchDish('beach', 'nope')).toThrow();
    expect(() => branchPart('beach', 'nope')).toThrow();
    expect(branchPart('beach', 'grilled_shrimp').from).toBe('grill');
  });
});
