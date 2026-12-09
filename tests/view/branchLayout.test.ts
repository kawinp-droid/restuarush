import { describe, expect, it } from 'vitest';
import { BRANCH_IDS, BRANCHES } from '../../src/core/branch/data';
import { BIN_Y, branchLayout } from '../../src/view/branchLayout';

describe('branch kitchen layout', () => {
  it('every bin of the branch is drawn once: under its own station, or in the sauce box', () => {
    for (const b of BRANCH_IDS) {
      const l = branchLayout(b, 2, 0, 1280);
      for (const s of l.stations) expect(s.bins.map((x) => x.item), `${b}/${s.st.id}`).toEqual(BRANCHES[b].bins[s.st.id]);
      expect(l.table.bins.map((x) => x.item)).toEqual(BRANCHES[b].bins.plates);
    }
    expect(branchLayout('beach', 2, 0, 1280).stations.find((s) => s.st.id === 'blender')!.bins.map((x) => x.item)).toEqual(['ice', 'mango', 'strawberry', 'coconut']);
  });

  for (const [left, right] of [[0, 1280], [-139, 1419]]) {
    it(`keeps stands in order, inside the screen and apart (${right - left} wide)`, () => {
      for (const b of BRANCH_IDS) {
        for (const n of [1, 2, 4]) {
          const l = branchLayout(b, n, left, right);
          const boxes = [...l.stations, l.table];
          boxes.forEach((x, i) => {
            expect(x.x).toBeGreaterThanOrEqual(left);
            expect(x.x + x.w).toBeLessThanOrEqual(right + 0.01);
            if (i > 0) expect(x.x).toBeGreaterThan(boxes[i - 1].x + boxes[i - 1].w);
          });
          for (const s of l.stations) {
            for (const bin of s.bins) expect(Math.abs(bin.x - (s.x + s.w / 2))).toBeLessThan(s.w / 2);
            for (const sp of s.slots) expect(sp.x).toBeGreaterThan(s.x);
            expect(s.machine.h).toBeGreaterThan(150);
          }
          expect(l.table.plates).toHaveLength(n);
          expect(l.table.trash.y).toBe(BIN_Y);
          expect(l.binW).toBeGreaterThan(50);
        }
      }
    });
  }
});
