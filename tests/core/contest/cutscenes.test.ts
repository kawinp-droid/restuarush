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
