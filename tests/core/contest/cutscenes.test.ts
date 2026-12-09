import { expect, test } from 'vitest';
import { CUTSCENES, cutsceneKeys, totalSec } from '../../../src/core/contest/cutscenes';
import { CONTEST_ART_KEYS } from '../../../src/view/contestArtKeys';
import { STRINGS, type TextKey } from '../../../src/i18n';
import { defaultContest, mergeContest, parseContest } from '../../../src/core/contest/progress';

test('opening and champion last 10–15 s and elimination 3–5 s', () => {
  for (const id of ['opening', 'champion'] as const) {
    expect(totalSec(CUTSCENES[id])).toBeGreaterThanOrEqual(10);
    expect(totalSec(CUTSCENES[id])).toBeLessThanOrEqual(15);
  }
  expect(totalSec(CUTSCENES.elimination)).toBeGreaterThanOrEqual(3);
  expect(totalSec(CUTSCENES.elimination)).toBeLessThanOrEqual(5);
  expect(CUTSCENES.opening).toHaveLength(5);
  expect(CUTSCENES.champion).toHaveLength(5);
});

test('every key a cutscene uses is in CONTEST_ART_KEYS', () => {
  const all = new Set(CONTEST_ART_KEYS);
  for (const id of ['opening', 'elimination', 'champion'] as const) {
    // the elimination's teammate key is filled in per round
    for (const tm of ['tm1', 'tm2', 'tm3', 'tm4']) {
      for (const k of cutsceneKeys(id, { tm })) expect(all.has(k), k).toBe(true);
    }
  }
});

test('every say textKey exists in th and en', () => {
  for (const shots of Object.values(CUTSCENES)) {
    for (const s of shots) {
      if (!s.say) continue;
      for (const lang of ['th', 'en'] as const) {
        expect(STRINGS[lang][s.say.textKey as TextKey], `${lang} ${s.say.textKey}`).toBeTruthy();
        if (s.say.who) expect(STRINGS[lang][s.say.who as TextKey], `${lang} ${s.say.who}`).toBeTruthy();
      }
    }
  }
});

test('introSeen belongs to the kept run (a knock-out plays the opening again)', () => {
  const seen = { ...defaultContest(), introSeen: true };
  expect(mergeContest(defaultContest(), seen).introSeen).toBe(false);
  expect(mergeContest(seen, defaultContest()).introSeen).toBe(true);
  expect(parseContest({ introSeen: true }).introSeen).toBe(true);
  expect(parseContest({}).introSeen).toBe(false);
});

test('each branch has a 4-shot opening of 10–15 s whose pictures are all cut', async () => {
  const raster = (await import('../../../src/rasterArt.json')).default as Record<string, unknown>;
  const { BRANCH_IDS } = await import('../../../src/core/branch/data');
  // the main shop's own pictures (the counter, the floor) are always loaded
  const { ASSET_KEYS } = await import('../../../src/assets');
  const always = new Set<string>(ASSET_KEYS);
  for (const b of BRANCH_IDS) {
    const shots = CUTSCENES[`branch_${b}`];
    expect(shots, b).toHaveLength(4);
    expect(totalSec(shots)).toBeGreaterThanOrEqual(10);
    expect(totalSec(shots)).toBeLessThanOrEqual(15);
    for (const k of cutsceneKeys(`branch_${b}`)) expect(raster[k] || always.has(k), k).toBeTruthy();
    // the first customer comes alone
    expect(shots[2].layers.filter((l) => l.key.includes('_cust_')), b).toHaveLength(1);
  }
});
