import { describe, expect, it } from 'vitest';
import { bubbleRow } from '../../src/view/bubbleRow';

const L = -139, R = 1419;

describe('drift menus', () => {
  it('a menu waits off screen with its boat and sails in with it', () => {
    expect(bubbleRow([{ w: 120, want: -320 }], L, R)).toEqual([-320]);
    expect(bubbleRow([{ w: 120, want: -150 }], L, R)).toEqual([-150]);
  });

  it('a boat leaving by the right keeps its menu on screen', () => {
    expect(bubbleRow([{ w: 120, want: 1500 }], L, R)).toEqual([R - 8 - 60]);
  });

  it('menus never overlap, and crowding at the right does not drag an arriving menu off its boat', () => {
    const xs = bubbleRow([{ w: 120, want: 1390 }, { w: 120, want: -200 }, { w: 200, want: 1350 }, { w: 120, want: 600 }, { w: 120, want: 620 }], L, R);
    expect(xs[1]).toBe(-200);
    const row = [[xs[0], 120], [xs[2], 200], [xs[3], 120], [xs[4], 120]].sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < row.length; i++) expect(row[i][0] - row[i][1] / 2).toBeGreaterThanOrEqual(row[i - 1][0] + row[i - 1][1] / 2 + 10);
    expect(row[3][0] + row[3][1] / 2).toBeLessThanOrEqual(R - 8);
  });
});
