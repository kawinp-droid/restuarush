import { describe, expect, it } from 'vitest';
import { BoatLanes, LANES } from '../../src/view/boatLanes';

describe('boat lanes', () => {
  it('puts boats near and far in turn, in the order they arrive', () => {
    const l = new BoatLanes();
    expect([3, 7, 8, 12].map((b) => l.of(b))).toEqual(['near', 'far', 'near', 'far']);
  });

  it('keeps every boat far while a boss is moored in front', () => {
    const l = new BoatLanes(true);
    expect([3, 7, 8].map((b) => l.of(b))).toEqual(['far', 'far', 'far']);
  });

  it('keeps a boat, and both its riders, in the lane it came in on', () => {
    const l = new BoatLanes();
    l.of(1);
    const lane = l.of(2);
    l.of(5);
    expect(l.of(2)).toBe(lane);
  });

  it('draws the far lane smaller, higher up and behind the near one', () => {
    // a rider in the far lane has to look smaller than a boss moored in the near one
    expect(LANES.far.scale).toBeLessThanOrEqual(0.7);
    expect(LANES.far.lift).toBeGreaterThan(LANES.near.lift);
    expect(LANES.far.depth + 2).toBeLessThan(LANES.near.depth + 1);
  });
});
