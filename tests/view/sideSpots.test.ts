import { expect, test } from 'vitest';
import { coneAt, cupAt } from '../../src/view/layout';

test('up to four cups and cones each get their own spot beside the machine', () => {
  for (const at of [cupAt, coneAt]) {
    for (let n = 1; n <= 4; n++) {
      const spots = at(n);
      expect(spots).toHaveLength(n);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const apart = Math.abs(spots[i].x - spots[j].x) >= 30 || Math.abs(spots[i].y - spots[j].y) >= 50;
        expect(apart).toBe(true);
      }
    }
  }
});
