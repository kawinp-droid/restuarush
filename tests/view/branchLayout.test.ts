import { describe, expect, it } from 'vitest';
import { BRANCH_IDS, BRANCHES } from '../../src/core/branch/data';
import { BIN_H, BIN_Y, branchGeo, branchLayout } from '../../src/view/branchLayout';
import { H } from '../../src/view/layout';

describe('branch kitchen layout', () => {
  it('Amphawa: less water, bigger machines, spots and trays (phones)', () => {
    const am = branchGeo('amphawa');
    const be = branchGeo('beach');
    expect(be).toMatchObject({ counterY: 404, binY: BIN_Y, binH: BIN_H });
    expect(be.counterY - am.counterY).toBeGreaterThanOrEqual(80);
    const a = branchLayout('amphawa', 2, -139, 1419);
    const b = branchLayout('beach', 2, -139, 1419);
    const tallest = (l: typeof a) => Math.max(...l.stations.flatMap((s) => (s.machine ? [s.machine] : s.machines)).map((m) => m.h));
    expect(tallest(a)).toBeGreaterThan(tallest(b) + 20);
    expect(a.geo.slotR).toBeGreaterThan(b.geo.slotR);
    // a tray shows more of itself above the screen's foot
    const shown = (l: typeof a) => Math.min(...l.stations.flatMap((s) => s.bins).map((x) => H - (x.y - x.h / 2)));
    expect(shown(a)).toBeGreaterThan(shown(b) + 40);
    // the sauce box: tall pots — the bottom row spills past the foot like the station trays,
    // and the top row spills down over it
    for (const x of a.table.bins) expect(x.y).toBeLessThan(H);
    expect(a.table.bins[0].h).toBeGreaterThanOrEqual(104);
    expect(a.table.bins[3].h).toBeGreaterThan(a.table.bins[0].h);
    expect(a.geo.custY).toBeLessThan(b.geo.custY);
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
          expect(l.table.plates).toHaveLength(n);
          expect(Math.abs(l.table.trash.y - l.geo.binY)).toBeLessThan(l.geo.binH / 2);
          expect(l.binW).toBeGreaterThan(50);
        }
      }
    });
  }
});
