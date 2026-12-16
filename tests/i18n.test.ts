import { afterEach, expect, test } from 'vitest';
import { GUESTS } from '../src/core/branch/isekai/guests';
import { UPGRADES } from '../src/core/upgrades';
import { getLang, setLang, STRINGS, t } from '../src/i18n';

afterEach(() => setLang('th'));

test('Thai is the default language', () => {
  expect(getLang()).toBe('th');
  expect(t('menu.openShop')).toBe('เปิดร้าน');
});

test('switching to English changes the text', () => {
  setLang('en');
  expect(t('menu.openShop')).toBe('Open Shop');
});

test('every key has text in both languages, with the same placeholders', () => {
  const th = STRINGS.th as Record<string, string>;
  const en = STRINGS.en as Record<string, string>;
  expect(Object.keys(en).sort()).toEqual(Object.keys(th).sort());
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
  for (const k of Object.keys(th)) {
    expect(th[k].length, k).toBeGreaterThan(0);
    expect(en[k].length, k).toBeGreaterThan(0);
    expect(holes(en[k]), k).toEqual(holes(th[k]));
  }
});

test('placeholders are filled in', () => {
  expect(t('game.levelLabel', { n: 7 })).toBe('ด่าน 7');
  setLang('en');
  expect(t('result.best', { best: 120, total: 900 })).toBe('Best round 120  ·  Total earned 900');
});

test('every isekai customer has a name and a quirk line in both languages', () => {
  for (const s of [STRINGS.th, STRINGS.en] as Record<string, string>[]) {
    for (const g of GUESTS) for (const k of [`branch.guest.${g.id}`, `branch.quirk.${g.id}`]) expect(s[k], k).toBeTruthy();
  }
});

test('every upgrade has a name and description in both languages', () => {
  for (const lang of ['th', 'en'] as const) {
    setLang(lang);
    for (const u of UPGRADES) {
      expect(t(`upg.${u.id}.name`).length).toBeGreaterThan(0);
      expect(t(`upg.${u.id}.desc`).length).toBeGreaterThan(0);
    }
  }
});

test('Restuarush is never translated', () => {
  for (const lang of ['th', 'en'] as const) {
    for (const v of Object.values(STRINGS[lang])) expect(v).not.toMatch(/เรสตัว|รีสตัว/);
  }
});
