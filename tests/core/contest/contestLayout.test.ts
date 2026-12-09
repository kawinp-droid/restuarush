import { expect, test } from 'vitest';
import { partCells } from '../../../src/view/contestLayout';
import { leavesContest } from '../../../src/view/contestArtKeys';

test('round 5 cook buttons are at least 80×80 design px and stay inside the station', () => {
  // round 5: four stations side by side, each 202 wide; the parts sit between y 530 and 704
  for (let n = 1; n <= 4; n++) {
    const cells = partCells(n, 20, 202, 526, 696);
    expect(cells).toHaveLength(n);
    for (const c of cells) {
      expect(c.w).toBeGreaterThanOrEqual(80);
      expect(c.h).toBeGreaterThanOrEqual(80);
      expect(c.x - c.w / 2).toBeGreaterThanOrEqual(20);
      expect(c.x + c.w / 2).toBeLessThanOrEqual(222);
      expect(c.y - c.h / 2).toBeGreaterThanOrEqual(526);
      expect(c.y + c.h / 2).toBeLessThanOrEqual(696);
    }
  }
});

test('contest art stays loaded between the contest screens and goes when leaving them', () => {
  for (const k of ['Contest', 'ContestHub', 'Cutscene']) expect(leavesContest(k)).toBe(false);
  for (const k of ['Menu', 'Game', 'Ranking']) expect(leavesContest(k)).toBe(true);
});
