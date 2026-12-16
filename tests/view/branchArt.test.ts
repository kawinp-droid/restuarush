import { describe, expect, it } from 'vitest';
import { BRANCHES, BRANCH_IDS, itemArt, potItems } from '../../src/core/branch/data';
import raster from '../../src/rasterArt.json';
import { branchArtKeys, branchCutKeys, leavesBranch, MOODS, RIDE_MOODS, rideMood, STATION_PICS } from '../../src/view/branchArtKeys';

const R = raster as Record<string, unknown>;

describe('branch art', () => {
  it.each(BRANCH_IDS)('%s: every dish, part, station, tray and customer has a key, and every key is cut', (b) => {
    const keys = branchArtKeys(b);
    const d = BRANCHES[b];
    for (const x of d.dishes) expect(keys).toContain(`br_${b}_dish_${x.id}`);
    for (const x of d.parts) expect(keys).toContain(itemArt(b, x.id));
    if (STATION_PICS[b]) for (const s of d.stations) expect(keys).toContain(`br_${b}_station_${s.pic}`);
    for (const c of d.customers) for (const m of MOODS) expect(keys).toContain(`${c}_${m}`);
    for (const it of [...d.trays, ...potItems(b)]) expect(keys).toContain(itemArt(b, it));
    for (const k of [...keys, ...branchCutKeys(b)]) expect(R[k], k).toBeTruthy();
  });

  it('amphawa has its boats', () => {
    const size = raster as Record<string, { w: number; h: number }>;
    for (const name of ['boat_awning', 'boat_long', 'boat_row', 'guest_1', 'guest_2', 'guest_3', 'guest_4']) {
      const moods = RIDE_MOODS.map((m) => `br_amphawa_${name}_${m}`);
      expect(branchArtKeys('amphawa')).toEqual(expect.arrayContaining(moods));
      // the same box for every mood: the hull must not jump when the rider's mood changes
      for (const k of moods) expect([size[k].w, size[k].h], k).toEqual([size[moods[0]].w, size[moods[0]].h]);
    }
  });

  it('amphawa has its four bosses, each in three moods of one size so the boat never jumps', () => {
    const keys = branchArtKeys('amphawa');
    for (const n of ['tycoon', 'lady', 'tour', 'chef']) {
      const size = RIDE_MOODS.map((m) => {
        const k = `br_amphawa_boss_${n}_${m}`;
        expect(keys).toContain(k);
        const a = (raster as Record<string, { w: number; h: number }>)[k];
        return a && `${a.w}x${a.h}`;
      });
      expect(size[0]).toBeTruthy();
      expect(new Set(size).size).toBe(1);
    }
  });

  it('a boat still waiting gets fed up once the shop is falling behind it', () => {
    expect([-320, 500, 959, 960, 1300].map(rideMood)).toEqual(['ok', 'ok', 'ok', 'angry', 'angry']);
  });

  it('leaving the branch screens frees the pictures', () => {
    for (const s of ['Branch', 'BranchHub', 'BranchMap', 'BranchShop', 'Cutscene']) expect(leavesBranch(s)).toBe(false);
    for (const s of ['Menu', 'BranchList', 'Game']) expect(leavesBranch(s)).toBe(true);
  });
});
