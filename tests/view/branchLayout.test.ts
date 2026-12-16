import { describe, expect, it } from 'vitest';
import { BRANCH_IDS, BRANCHES } from '../../src/core/branch/data';
import { BIN_H, BIN_Y, branchGeo, branchLayout, listCards } from '../../src/view/branchLayout';
import { H, W } from '../../src/view/layout';

describe('branch list cards', () => {
  it('four stay where they were', () => {
    expect(listCards(4)).toEqual([0, 1, 2, 3].map((i) => ({ x: W / 2 + (i - 1.5) * 306, w: 290 })));
  });

  it('a wide phone has room for five as wide as ever', () => {
    const cards = listCards(5, 1558);
    expect(cards.map((c) => c.w)).toEqual([290, 290, 290, 290, 290]);
    expect(cards[0].x - 145).toBeGreaterThanOrEqual(W / 2 - 1558 / 2 + 12);
  });

  it('five fit the screen side by side, at least 12 apart', () => {
    const cards = listCards(BRANCH_IDS.length);
    expect(cards).toHaveLength(5);
    expect(cards[0].x - cards[0].w / 2).toBeGreaterThanOrEqual(12);
    expect(cards[4].x + cards[4].w / 2).toBeLessThanOrEqual(W - 12);
    cards.slice(1).forEach((c, i) => expect(c.x - c.w / 2 - (cards[i].x + cards[i].w / 2)).toBeGreaterThanOrEqual(12));
  });
});

describe('branch kitchen layout', () => {
  it('Amphawa: less water, bigger machines, spots and trays (phones)', () => {
    const am = branchGeo('amphawa');
    const be = branchGeo('beach');
    expect(be).toMatchObject({ counterY: 404, binY: BIN_Y, binH: BIN_H });
    expect(be.counterY - am.counterY).toBe(0);
    const a = branchLayout('amphawa', 2, -139, 1419);
    const b = branchLayout('beach', 2, -139, 1419);
    const tallest = (l: typeof a) => Math.max(...l.stations.flatMap((s) => (s.machine ? [s.machine] : s.machines)).map((m) => m.h));
    expect(tallest(a)).toBeGreaterThan(tallest(b) + 20);
    expect(a.geo.slotR).toBeGreaterThan(b.geo.slotR);
    // a tray shows more of itself above the screen's foot
    const shown = (l: typeof a) => Math.min(...l.stations.flatMap((s) => s.bins).map((x) => H - (x.y - x.h / 2)));
    expect(shown(a)).toBeGreaterThan(shown(b) + 40);
    // the sauce box: a single row of tall pots spilling past the foot like the station trays
    for (const x of a.table.bins) expect(x.y).toBeLessThan(H);
    expect(a.table.bins[0].h).toBeGreaterThanOrEqual(104);
    expect(a.table.bins[3].h).toBe(a.table.bins[0].h);
    expect(a.geo.custY).toBeLessThan(b.geo.custY);
  });

  it('Amphawa: three plates capped, and the griddle, boiler and charcoal grill big and balanced', () => {
    const l = branchLayout('amphawa', 4, -139, 1419); // even asked for four, the table holds three
    expect(l.table.plates).toHaveLength(3);
    const at = (id: string) => l.stations.find((s) => s.st.id === id)!;
    const griddle = at('griddle'), boiler = at('boiler'), charcoal = at('charcoal');
    // all three cooking stations are wider than the old 193 / 165 / 185 px stands on this screen
    expect(griddle.w).toBeGreaterThan(210);
    expect(boiler.w).toBeGreaterThan(195);
    expect(charcoal.w).toBeGreaterThan(200);
    // and near enough equal: the widest is within 15% of the narrowest
    const widths = [griddle.w, boiler.w, charcoal.w];
    expect(Math.max(...widths) / Math.min(...widths)).toBeLessThan(1.15);
    // their trays and grill spots grew with the stands
    for (const s of [griddle, boiler, charcoal]) for (const bin of s.bins) expect(bin.w).toBeGreaterThan(80);
    expect(griddle.slots[1].x - griddle.slots[0].x).toBeGreaterThan(95);
    expect(charcoal.slots[1].x - charcoal.slots[0].x).toBeGreaterThan(95);
    // the plate row sits left, packed closer, clear of the fan resting over the trash can
    const plats = l.table.plates;
    expect(plats[1].x - plats[0].x).toBeLessThanOrEqual(140);
    expect(plats[2].x - plats[1].x).toBeLessThanOrEqual(140);
    const rowCx = (plats[0].x + plats[2].x) / 2;
    const sauceCx = (l.table.bins[0].x + l.table.bins[3].x) / 2;
    expect(Math.abs(rowCx - sauceCx)).toBeLessThanOrEqual(2);
    // plate art is 132 wide; its right edge must clear the fan (86 wide on the trash can below-right)
    expect(plats[2].x + 66).toBeLessThan(l.table.trash.x - 43);
    expect(plats[0].x - 66).toBeGreaterThanOrEqual(l.table.x - 8);
    // a two-machine boiler still gets a fair share of its stand
    const two = branchLayout('amphawa', 3, -139, 1419, { boiler: 2 });
    const b2 = two.stations.find((s) => s.st.id === 'boiler')!;
    expect(b2.w).toBeGreaterThan(195);
    expect(b2.machines).toHaveLength(2);
    for (const m of b2.machines) expect(m.w).toBeGreaterThan(85);
  });


  it('every bin of the branch is drawn once: under its own station, or in the sauce box', () => {
    for (const b of BRANCH_IDS) {
      const l = branchLayout(b, 2, 0, 1280);
      for (const s of l.stations) expect(s.bins.map((x) => x.item), `${b}/${s.st.id}`).toEqual(BRANCHES[b].bins[s.st.id]);
      expect(l.table.bins.map((x) => x.item)).toEqual(BRANCHES[b].bins.plates);
    }
    expect(branchLayout('beach', 2, 0, 1280).stations.map((s) => s.st.id)).toEqual(['softserve', 'blender', 'fryer', 'grill']);
    expect(branchLayout('beach', 2, 0, 1280, { fryer: 2 }).stations.find((s) => s.st.id === 'fryer')!.machines).toHaveLength(2);
    expect(branchLayout('beach', 2, 0, 1280).stations.find((s) => s.st.id === 'blender')!.bins.map((x) => x.item)).toEqual(['ice', 'mango', 'strawberry', 'coconut']);
  });

  for (const [left, right] of [[0, 1280], [-139, 1419]]) {
    it(`keeps stands in order, inside the screen and apart (${right - left} wide)`, () => {
      for (const b of BRANCH_IDS) {
        for (const n of [1, 2, 4]) {
          const l = branchLayout(b, n, left, right);
          const boxes = [...l.stations, l.table].sort((a, c) => a.x - c.x);
          boxes.forEach((x, i) => {
            expect(x.x).toBeGreaterThanOrEqual(left);
            expect(x.x + x.w).toBeLessThanOrEqual(right + 0.01);
            if (i > 0) expect(x.x).toBeGreaterThan(boxes[i - 1].x + boxes[i - 1].w);
          });
          for (const s of l.stations) {
            for (const bin of s.bins) expect(Math.abs(bin.x - (s.x + s.w / 2))).toBeLessThan(s.w / 2);
            for (const sp of s.slots) expect(sp.x).toBeGreaterThan(s.x);
            for (const m of s.machine ? [s.machine] : s.machines) expect(m.h).toBeGreaterThan(150);
            expect(s.machine !== null || s.machines.length > 0 || s.st.id === 'dessert_case').toBe(true);
          }
          expect(l.table.plates).toHaveLength(b === 'amphawa' ? Math.min(n, 3) : n);
          expect(Math.abs(l.table.trash.y - l.geo.binY)).toBeLessThan(l.geo.binH / 2);
          expect(l.binW).toBeGreaterThan(50);
        }
      }
    });
  }
});

it('isekai: the plates stand in one row, never over each other, on a table no wider than with two', () => {
  for (const n of [2, 3, 4]) for (const [left, right] of [[0, 1280], [-139, 1419]]) {
    const t = branchLayout('isekai', n, left, right).table;
    expect(new Set(t.plates.map((p) => p.y)).size).toBe(1);
    expect(t.plates[1].x - t.plates[0].x).toBeGreaterThanOrEqual(80);
    expect(t.w).toBeCloseTo(branchLayout('isekai', 2, left, right).table.w);
  }
});

it('isekai: every tray ends on the screen, with at least as much of it to tap as before (124 px)', () => {
  for (const plates of [2, 3, 4]) for (const [left, right] of [[0, 1280], [-139, 1419]]) {
    const lay = branchLayout('isekai', plates, left, right);
    for (const bin of [...lay.stations.flatMap((s) => s.bins), ...lay.table.bins]) expect(bin.y + bin.h / 2).toBeLessThanOrEqual(720);
    for (const bin of lay.stations.flatMap((s) => s.bins)) {
      expect(bin.h).toBeGreaterThanOrEqual(124);
      expect(bin.y - bin.h / 2).toBeGreaterThanOrEqual(lay.geo.machineBottom);
    }
  }
});
