import { describe, expect, it } from 'vitest';
import { pickDrop } from '../../src/view/dropPick';

const z = (id: string, x: number, y: number, w: number, h: number, rank?: number) => ({ t: { id, rank }, x, y, w, h });
const pick = (zones: ReturnType<typeof z>[], x: number, y: number): string | undefined => pickDrop(zones, x, y, 24)?.id;

describe('which drop target takes the plate', () => {
  it('without ranks: the nearest middle among the padded boxes', () => {
    const zones = [z('a', 0, 0, 100, 100), z('b', 90, 0, 100, 100)];
    expect(pick(zones, 60, 50)).toBe('a');
    expect(pick(zones, 99, 50)).toBe('b');
    expect(pick(zones, 210, 50)).toBe('b');
    expect(pick(zones, 260, 50)).toBeUndefined();
  });

  it("another boat's menu beats the boss, and the boss beats a boat passing behind him", () => {
    const boss = z('boss', 465, 150, 350, 240, 1);
    const behind = z('boat', 540, 150, 250, 240, 0);
    const menu = z('boat', 780, 120, 119, 96, 2);
    expect(pick([behind, boss, menu], 665, 300)).toBe('boss');
    expect(pick([behind, boss, menu], 800, 190)).toBe('boat');
  });

  it('a near miss still finds the closest', () => {
    expect(pick([z('boss', 465, 150, 350, 240, 1), z('menu', 900, 120, 119, 96, 2)], 890, 170)).toBe('menu');
  });
});
