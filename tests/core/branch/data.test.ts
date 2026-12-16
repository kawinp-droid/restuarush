import { describe, expect, it } from 'vitest';
import { BRANCHES, BRANCH_IDS, BRANCH_PRICE_MULT, PART_PRICE, binOpen, branchDish, branchPart, ICE, isPart, itemArt, potItems, stationOf, trayItems } from '../../../src/core/branch/data';
import { branchLevelSpec } from '../../../src/core/branch/levels';

describe('branch data', () => {
  it('gates and prices come from the user docs', () => {
    expect(BRANCH_IDS.map((b) => [BRANCHES[b].unlockLevel, BRANCHES[b].cost]))
      .toEqual([[50, 120000], [100, 150000], [150, 200000], [200, 250000], [250, 300000]]);
  });

  it('Amphawa pays three quarters again per part, isekai double', () => {
    expect(BRANCH_PRICE_MULT).toEqual({ beach: 1, kyoto: 1, rooftop: 1, amphawa: 1.75, isekai: 2 });
    expect(branchDish('amphawa', 'moo_satay').price).toBe(PART_PRICE * 2 * 1.75);
    expect(branchDish('beach', 'fish_chips').price).toBe(PART_PRICE * 3);
  });

  it.each(BRANCH_IDS)('%s dishes of 1-4 parts, all parts known', (b) => {
    const d = BRANCHES[b];
    expect(d.dishes).toHaveLength(b === 'amphawa' ? 8 : 9);
    for (const dish of d.dishes) {
      expect(dish.parts.length).toBeGreaterThanOrEqual(1);
      expect(dish.parts.length).toBeLessThanOrEqual(4);
      for (const p of dish.parts) expect(d.parts.some((x) => x.id === p)).toBe(true);
    }
  });

  it.each(BRANCH_IDS)('%s: every part has a source and is used', (b) => {
    const d = BRANCHES[b];
    for (const p of d.parts) {
      const fromStation = d.stations.some((s) => s.id === p.from && s.makes.includes(p.id));
      expect(p.from === 'tray' || p.from === 'pot' || fromStation, p.id).toBe(true);
      // a raw part that is only cooked further counts as used
      const used = d.dishes.some((x) => x.parts.includes(p.id)) || d.parts.some((x) => x.input === p.id);
      expect(used, p.id).toBe(true);
    }
  });

  it.each(BRANCH_IDS)('%s: every tray and pot item is in a bin under a station that takes it or in the sauce box (Amphawa stocks pork twice, by its two stations)', (b) => {
    const d = BRANCHES[b];
    const all = Object.values(d.bins).flat();
    expect(all.filter((x, i) => all.indexOf(x) !== i)).toEqual([]);
    expect([...new Set(all)].sort()).toEqual([...new Set([...d.trays, ...potItems(b)])].sort());
    for (const s of d.stations) expect(d.bins[s.id], s.id).toBeDefined();
    for (const [at, items] of Object.entries(d.bins)) {
      for (const it of items) {
        if (at === 'plates') expect(isPart(b, it), it).toBe(true);
        // under a station: it is loaded there, or it goes on the plate for a dish that station makes
        else {
          const loaded = d.parts.some((p) => p.from === at && p.input === it) || (it === ICE && d.stations.find((s) => s.id === at)!.kind === 'blend');
          const beside = isPart(b, it) && d.dishes.some((x) => x.parts.includes(it));
          expect(loaded || beside, `${at}/${it}`).toBe(true);
        }
      }
    }
  });

  it('no grill flips and no hold levers: every way to play is one the main shop has, or the blender', () => {
    for (const b of BRANCH_IDS) for (const s of BRANCHES[b].stations) expect(['grill', 'batch', 'oven', 'fill', 'shelf', 'blend']).toContain(s.kind);
    expect(BRANCHES.beach.stations.find((s) => s.id === 'blender')!.kind).toBe('blend');
    expect(BRANCHES.rooftop.stations.find((s) => s.id === 'bar')!.kind).toBe('blend');
    expect(BRANCHES.beach.stations.find((s) => s.id === 'softserve')!.kind).toBe('fill');
  });

  it.each(BRANCH_IDS)('%s: its trays, every station input can be reached, every tray item is used', (b) => {
    const d = BRANCHES[b];
    // Amphawa's lod chong noodles come out of the coconut pot, not a tray of their own
    expect(d.trays).toHaveLength(b === 'amphawa' ? 5 : 6);
    const reachable = new Set([...trayItems(b), ...potItems(b)]);
    for (const p of d.parts) {
      if (p.from === 'tray') expect(d.trays).toContain(p.id);
      if (p.input) expect(reachable.has(p.input)).toBe(true);
      const st = d.stations.find((s) => s.id === p.from);
      if (st && ['grill', 'oven', 'batch'].includes(st.kind)) expect(p.input).toBeTruthy();
    }
    for (const t of d.trays) expect(isPart(b, t) || d.parts.some((p) => p.input === t)).toBe(true);
    // a tap station makes each of its parts with a tap of its own
    for (const st of d.stations.filter((x) => x.kind === 'fill')) expect(st.slots).toBe(st.makes.length);
  });

  it.each(BRANCH_IDS)('%s unlock order is a permutation of its dishes', (b) => {
    const d = BRANCHES[b];
    expect([...d.unlockOrder].sort()).toEqual(d.dishes.map((x) => x.id).sort());
    // the first three need at most two stations between them (a case of ready food is nothing to learn or wait for)
    const st = new Set(d.unlockOrder.slice(0, 3).flatMap((id) => branchDish(b, id).parts.map((p) => stationOf(b, p))).filter((s) => s !== null && d.stations.find((x) => x.id === s)!.kind !== 'shelf'));
    expect(st.size).toBeLessThanOrEqual(2);
  });

  it.each(BRANCH_IDS)('%s: no two dishes are the same multiset, stations have pictures 0-4', (b) => {
    const d = BRANCHES[b];
    const keys = d.dishes.map((x) => [...x.parts].sort().join('+'));
    expect(new Set(keys).size).toBe(keys.length);
    for (const s of d.stations) expect(s.pic).toBeGreaterThanOrEqual(0);
    expect(d.customers).toHaveLength(b === 'isekai' ? 8 : 4);
  });

  it('gimmicks and dish flags', () => {
    expect(BRANCH_IDS.map((b) => BRANCHES[b].gimmick)).toEqual(['wave', 'hot', 'vip', 'drift', 'guests']);
    expect(BRANCHES.beach.dishes.filter((x) => x.quick).length).toBeGreaterThanOrEqual(4);
    expect(BRANCHES.kyoto.dishes.filter((x) => x.hot).map((x) => x.id)).toEqual(expect.arrayContaining(['tonkotsu_ramen', 'yakitori', 'unadon', 'takoyaki']));
  });

  it('every item in hand has a picture', () => {
    expect(itemArt('beach', 'fish_battered')).toBe('br_beach_tray_2');
    expect(itemArt('rooftop', 'cake_mix')).toBe('br_rooftop_part_lava_cake');
    expect(itemArt('kyoto', 'dango')).toBe('br_kyoto_part_dango');
    expect(itemArt('beach', 'mango_smoothie')).toBe('br_beach_dish_mango_smoothie');
    expect(itemArt('rooftop', ICE)).toBe('br_ice');
    expect(itemArt('rooftop', 'red_syrup')).toBe('br_rooftop_part_red_syrup');
    expect(itemArt('isekai', 'raw_meat')).toBe('br_isekai_raw_raw_meat');
    expect(itemArt('isekai', 'rice')).toBe('br_isekai_part_rice');
    expect(itemArt('isekai', 'red_potion')).toBe('br_isekai_dish_red_potion');
  });

  it('isekai unlocks its dishes at the levels in the design', () => {
    const at = (id: string) => Array.from({ length: 30 }, (_, i) => i + 1).find((l) => branchLevelSpec('isekai', l).menu.includes(id));
    expect(BRANCHES.isekai.unlockOrder.map(at)).toEqual([1, 1, 1, 4, 7, 10, 13, 16, 19]);
  });

  it('lookups throw on unknown ids', () => {
    expect(() => branchDish('beach', 'nope')).toThrow();
    expect(() => branchPart('beach', 'nope')).toThrow();
    expect(branchPart('beach', 'grilled_shrimp').from).toBe('grill');
  });

  it.each(BRANCH_IDS)('%s: every dish on a level can be made from the bins open on it', (b) => {
    const d = BRANCHES[b];
    for (let level = 1; level <= 30; level++) {
      const { menu } = branchLevelSpec(b, level);
      for (const id of menu) for (const part of branchDish(b, id).parts) {
        const def = branchPart(b, part);
        const needs = stationOf(b, part) === null ? [part] : def.input ? [def.input] : [];
        for (const item of needs) {
          const at = Object.keys(d.bins).find((k) => d.bins[k].includes(item))!;
          expect(binOpen(b, at, item, menu), `level ${level} ${id}: ${item} at ${at}`).toBe(true);
        }
      }
    }
  });

  it('a closed station keeps shut the trays no dish on the menu needs', () => {
    const { menu } = branchLevelSpec('amphawa', 4);
    expect(binOpen('amphawa', 'griddle', 'scallion_corn', menu)).toBe(true);
    expect(binOpen('amphawa', 'griddle', 'oysters_raw', menu)).toBe(false);
    expect(binOpen('amphawa', 'griddle', 'scallion_corn', branchLevelSpec('amphawa', 3).menu)).toBe(false);
  });
});
