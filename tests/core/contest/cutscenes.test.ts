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
    // the first customer comes alone (at Amphawa their own boat is the picture)
    const first = shots[2].layers.filter((l) => l.key.includes('_cust_') || l.key.startsWith('br_amphawa_guest_'));
    expect(first, b).toHaveLength(1);
    if (b !== 'amphawa') expect(first[0].key).toContain('_cust_');
  }
});

test('All Star opening: 9 panels, four teammates one per panel, then the judges and the line-up', () => {
  const o = CUTSCENES.as_opening;
  expect(o).toHaveLength(9);
  expect(o[0].bg).toBe('as_bg_gate');
  expect(o[1].layers.map((l) => l.key)).toEqual(['as_player']);
  for (const [i, tm] of ['tm1', 'tm2', 'tm3', 'tm4'].entries()) {
    expect(o[2 + i].layers.map((l) => l.key)).toEqual([`as_${tm}_intro`]);
    expect(o[2 + i].say?.textKey).toBe(`contest.as.cut.${tm}`);
  }
  expect(o[6].layers.map((l) => l.key)).toEqual(['as_player_intro']);
  expect(o[7].bg).toBe('as_bg_judges');
  expect(o[7].layers.map((l) => l.key)).toEqual(['as_chef_fr_idle', 'as_chef_jp_idle', 'as_chef_th_idle']);
  expect(o[8].fx).toEqual(expect.arrayContaining(['fireworks', 'confetti']));
  expect(totalSec(o)).toBeLessThanOrEqual(30);
});

test('All Star elimination and champion use only All Star pictures (which fall back until cut)', () => {
  const all = new Set(CONTEST_ART_KEYS);
  for (const id of ['as_opening', 'as_elimination', 'as_champion'] as const) {
    for (const tm of ['tm1', 'tm2', 'tm3', 'tm4']) {
      for (const k of cutsceneKeys(id, { tm })) {
        expect(all.has(k), k).toBe(true);
        expect(k.startsWith('as_') || k.includes('allstar'), `${id}: ${k}`).toBe(true);
      }
    }
  }
  expect(CUTSCENES.as_champion.map((s) => s.say?.textKey).filter(Boolean)).toContain('contest.as.cut.c3');
});

test('Amphawa boats sail in from the left, bow first, as they do in the kitchen', () => {
  const boats = CUTSCENES.branch_amphawa.flatMap((s) => s.layers).filter((l) => /^br_amphawa_(boat|guest)_/.test(l.key));
  expect(boats).toHaveLength(3);
  for (const l of boats) {
    expect(l.from!.x + l.w / 2, l.key).toBeLessThan(0);
    expect(l.to.x, l.key).toBeGreaterThan(l.from!.x);
  }
});
