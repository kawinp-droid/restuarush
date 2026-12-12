import { expect, test } from 'vitest';
import { partCells } from '../../../src/view/contestLayout';
import { roleParts, ROLE_STATIONS, type DuoRound, type Role } from '../../../src/core/duo/menu';
import { component } from '../../../src/core/contest/menu';

// DuoScene: stations run from x 20 to 1262 (A) or to the plate at 884-14 (B); parts sit between y 536 and 712
test('every duo cook part has a button inside its station, every round', () => {
  for (const round of [1, 2, 3] as DuoRound[]) {
    for (const role of ['A', 'B'] as Role[]) {
      const cook = ROLE_STATIONS[role].filter((st) => st !== 'plate');
      const colW = ((role === 'A' ? 1262 : 870) - 20) / cook.length;
      cook.forEach((st, i) => {
        const x = 20 + colW * i + 4, w = colW - 8;
        const parts = [...roleParts(round, role)].filter((c) => component(c).station === st);
        const cells = partCells(parts.length, x, w, 536, 712);
        expect(cells, `round ${round} ${st}`).toHaveLength(parts.length);
        for (const c of cells) {
          expect(c.w).toBeGreaterThanOrEqual(80);
          expect(c.h).toBeGreaterThanOrEqual(50);
          expect(c.x - c.w / 2).toBeGreaterThanOrEqual(x);
          expect(c.x + c.w / 2).toBeLessThanOrEqual(x + w);
          expect(c.y - c.h / 2, `round ${round} ${st} ${parts.length} parts`).toBeGreaterThanOrEqual(536);
          expect(c.y + c.h / 2, `round ${round} ${st} ${parts.length} parts`).toBeLessThanOrEqual(712);
        }
      });
    }
  }
});
