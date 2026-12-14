import { describe, expect, it } from 'vitest';
import { BRANCHES, BRANCH_IDS, itemArt, potItems } from '../../src/core/branch/data';
import raster from '../../src/rasterArt.json';
import { branchArtKeys, branchCutKeys, leavesBranch, MOODS } from '../../src/view/branchArtKeys';

const R = raster as Record<string, unknown>;

describe('branch art', () => {
  it.each(BRANCH_IDS)('%s: every dish, part, station, tray and customer has a key, and every key is cut', (b) => {
    const keys = branchArtKeys(b);
    const d = BRANCHES[b];
    for (const x of d.dishes) expect(keys).toContain(`br_${b}_dish_${x.id}`);
    for (const x of d.parts) expect(keys).toContain(itemArt(b, x.id));
    for (const s of d.stations) expect(keys).toContain(`br_${b}_station_${s.pic}`);
    for (const c of d.customers) for (const m of MOODS) expect(keys).toContain(`${c}_${m}`);
    for (const it of [...d.trays, ...potItems(b)]) expect(keys).toContain(itemArt(b, it));
    for (const k of [...keys, ...branchCutKeys(b)]) expect(R[k], k).toBeTruthy();
  });

  it('amphawa has its boats', () => {
    expect(branchArtKeys('amphawa')).toEqual(expect.arrayContaining(['br_amphawa_boat_awning', 'br_amphawa_boat_long', 'br_amphawa_boat_cover', 'br_amphawa_guest_1']));
  });

  it('leaving the branch screens frees the pictures', () => {
    for (const s of ['Branch', 'BranchHub', 'BranchMap', 'BranchShop', 'Cutscene']) expect(leavesBranch(s)).toBe(false);
    for (const s of ['Menu', 'BranchList', 'Game']) expect(leavesBranch(s)).toBe(true);
  });
});
