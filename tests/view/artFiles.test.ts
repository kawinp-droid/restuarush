import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ASSET_KEYS } from '../../src/assets';
import { RASTER } from '../../src/view/art';

/** One listed picture without a file and the live game stops at its "connection lost" screen for everybody (v0.11.0). */
it('every picture the game lists has its file', () => {
  const files = [...Object.keys(RASTER).map((k) => `${k}.webp`), ...ASSET_KEYS.filter((k) => !RASTER[k]).map((k) => `${k}.svg`)];
  expect(files.filter((f) => !existsSync(`public/assets/${f}`))).toEqual([]);
});
