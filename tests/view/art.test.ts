import { describe, expect, it } from 'vitest';
import { bodySize, fitScale, rasterKeys } from '../../src/view/art';

describe('art sizing', () => {
  const patty = { w: 348, h: 360, bw: 1, bh: 0.5, by: 0.75 };

  it('fits the body box, not the whole canvas', () => {
    // body is 348x180: width-limited in a 96x60 box
    expect(fitScale(patty, 96, 60)).toBeCloseTo(96 / 348);
    // height-limited in a 400x45 box
    expect(fitScale(patty, 400, 45)).toBeCloseTo(45 / 180);
  });

  it('treats a texture without manifest data as all body', () => {
    expect(bodySize(undefined, 120, 140)).toEqual({ w: 120, h: 140, by: 0.5 });
    expect(bodySize(patty, 348, 360)).toEqual({ w: 348, h: 180, by: 0.75 });
  });

  it('lists only raster keys that are not in the SVG key list', () => {
    const extra = rasterKeys(['coin']);
    expect(extra).not.toContain('coin');
    expect(extra).toContain('customer_1_happy');
  });
});
