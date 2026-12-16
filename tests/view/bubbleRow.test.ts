import { describe, expect, it } from 'vitest';
import { bubbleRow, menuCard, pairMenuX } from '../../src/view/bubbleRow';

const L = -139, R = 1419;

describe('drift menus', () => {
  it('in a tour boat each menu is on its own rider\'s side, and the two do not cross or touch', () => {
    for (const [a, b] of [[100, 170], [170, 100], [170, 170]]) {
      const xs = bubbleRow([{ w: a, want: pairMenuX(0, 500, a) }, { w: b, want: pairMenuX(1, 576, b) }], L, R);
      expect(xs[0]).toBeLessThan(500);
      expect(xs[1]).toBeGreaterThan(576);
      expect(xs[1] - b / 2 - (xs[0] + a / 2)).toBeGreaterThanOrEqual(10);
    }
  });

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

describe('menuCard', () => {
  it('grows with the dishes and leaves room round the pictures', () => {
    expect(menuCard(1, true)).toEqual({ w: 116, h: 96, step: 92 });
    expect(menuCard(3, true).w - menuCard(2, true).w).toBe(92);
    expect(menuCard(1, true).w).toBeGreaterThan(84);
  });

  it('cards laid out by their drawn width keep a gap', () => {
    const w = menuCard(1, true).w, two = menuCard(2, true).w;
    const xs = bubbleRow([{ w, want: 600 }, { w, want: 610 }, { w: two, want: 620 }], 0, 1280);
    expect(xs[1] - xs[0]).toBeGreaterThanOrEqual(w + 10);
    expect(xs[2] - xs[1]).toBeGreaterThanOrEqual((w + two) / 2 + 10);
  });
});
