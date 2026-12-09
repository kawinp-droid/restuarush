import { expect, test } from 'vitest';
import { buyUpgrade, cleanShopName, defaultSave, randomShopName, highestUnlockedLevel, loadSave, recordEndless, recordRound, SAVE_KEY, writeSave } from '../../src/core/save';

const store = (v: string | null) => ({ getItem: (k: string) => (k === SAVE_KEY ? v : null) });

test('loadSave returns defaults on garbage', () => {
  expect(loadSave(store('{not json'))).toEqual(defaultSave());
  expect(loadSave(store(null))).toEqual(defaultSave());
  expect(loadSave(store('{"version":99}'))).toEqual(defaultSave());
  expect(loadSave(store('42'))).toEqual(defaultSave());
});

test('bad fields fall back individually', () => {
  const s = loadSave(store(JSON.stringify({ version: 1, coins: 'lots', upgrades: { grillSpeed: 2, bogus: 3 }, stars: { 1: 2, x: 9 }, muted: true })));
  expect(s.coins).toBe(0);
  expect(s.upgrades).toEqual({ grillSpeed: 2 });
  expect(s.stars).toEqual({ 1: 2 });
  expect(s.muted).toBe(true);
});

test('round-trip', () => {
  let saved = '';
  const data = { ...defaultSave(), coins: 123, upgrades: { decor: 1 }, stars: { 1: 3 as const } };
  writeSave({ setItem: (_k, v) => { saved = v; } }, data);
  expect(loadSave(store(saved))).toEqual(data);
});

test('recordRound adds coins and keeps best stars', () => {
  let s = recordRound(defaultSave(), 1, 40, 2);
  s = recordRound(s, 1, 10, 0);
  expect(s.coins).toBe(50);
  expect(s.stars[1]).toBe(2);
});

test('failed round still records coins without stars entry', () => {
  const s = recordRound(defaultSave(), 1, 20, 0);
  expect(s.coins).toBe(20);
  expect(s.stars[1] ?? 0).toBe(0);
});

test('highest unlocked level', () => {
  expect(highestUnlockedLevel(defaultSave())).toBe(1);
  expect(highestUnlockedLevel({ ...defaultSave(), stars: { 1: 2, 2: 1 } })).toBe(3);
  const stars: Record<number, 1> = {};
  for (let l = 1; l <= 15; l++) stars[l] = 1;
  expect(highestUnlockedLevel({ ...defaultSave(), stars }, 10)).toBe(10);
  expect(highestUnlockedLevel({ ...defaultSave(), stars }, null)).toBe(16);
});

test('buyUpgrade spends coins, refuses when poor or maxed', () => {
  expect(buyUpgrade({ ...defaultSave(), coins: 49 }, 'grillSpeed')).toBeNull();
  const s = buyUpgrade({ ...defaultSave(), coins: 60 }, 'grillSpeed')!;
  expect(s.coins).toBe(10);
  expect(s.upgrades.grillSpeed).toBe(1);
  expect(buyUpgrade({ ...defaultSave(), coins: 9999, upgrades: { counter: 1 } }, 'counter')).toBeNull();
});

test('endless mode: level 10 stars unlock level 11', () => {
  expect(highestUnlockedLevel({ ...defaultSave(), stars: { 10: 1 } }, null)).toBe(11);
});

test('a version 1 save from the live game loads as version 2 with everything kept', () => {
  const v1 = { version: 1, coins: 1214, upgrades: { grillSlots: 2, sodaSpeed: 1, counter: 1 }, stars: { 1: 3, 2: 2, 15: 1 }, muted: true };
  const s = loadSave(store(JSON.stringify(v1)));
  expect(s).toEqual({
    ...defaultSave(), version: 2, coins: 1214, upgrades: { grillSlots: 2, sodaSpeed: 1, counter: 1 },
    stars: { 1: 3, 2: 2, 15: 1 }, muted: true,
    // already past level 15: everything up to pizza and special customers, plus the bought grill and counter
    tutorials: ['burger', 'fries', 'soda', 'pizza', 'special', 'grill', 'counter'],
  });
  expect(s.shopName).toBeNull();
  expect(s.musicMuted).toBe(false);
  expect(s.endless).toEqual({ rounds: 0, totalEarned: 0, bestRound: 0 });
  expect(s.syncPending).toBe(false);
});

test('version 2 fields round-trip and bad ones fall back', () => {
  let saved = '';
  const data = { ...defaultSave(), shopName: 'ร้านป้า', musicMuted: true, endless: { rounds: 4, totalEarned: 900, bestRound: 300 }, syncPending: true };
  writeSave({ setItem: (_k, v) => { saved = v; } }, data);
  expect(loadSave(store(saved))).toEqual(data);
  const bad = loadSave(store(JSON.stringify({ version: 2, shopName: 42, musicMuted: 'yes', endless: { rounds: -1, totalEarned: 5, bestRound: 'x' }, syncPending: 1 })));
  expect(bad.shopName).toBeNull();
  expect(bad.musicMuted).toBe(false);
  expect(bad.endless).toEqual({ rounds: 0, totalEarned: 5, bestRound: 0 });
  expect(bad.syncPending).toBe(false);
});

test('recordEndless adds coins, counts the round and keeps the best', () => {
  let s = recordEndless({ ...defaultSave(), coins: 10 }, 120);
  s = recordEndless(s, 80);
  expect(s.coins).toBe(210);
  expect(s.endless).toEqual({ rounds: 2, totalEarned: 200, bestRound: 120 });
});

test('spending coins never lowers the open-shop total', () => {
  const s = buyUpgrade(recordEndless(defaultSave(), 100), 'grillSpeed')!;
  expect(s.coins).toBe(50);
  expect(s.endless.totalEarned).toBe(100);
});

test('cleanShopName trims, collapses spaces and caps at 16 characters', () => {
  expect(cleanShopName('  ร้าน   ของฉัน ')).toBe('ร้าน ของฉัน');
  expect(Array.from(cleanShopName('ก'.repeat(20)) ?? '')).toHaveLength(16);
  expect(cleanShopName('   ')).toBeNull();
  expect(cleanShopName('a\nb\tc')).toBe('a b c');
});

test('randomShopName gives a generic shop name with four digits', () => {
  expect(randomShopName(() => 0.5)).toMatch(/^ร้านอร่อย #\d{4}$/);
  expect(randomShopName(() => 0)).toMatch(/^ร้านอร่อย #\d{4}$/);
  expect(randomShopName(() => 0.9999)).toMatch(/^ร้านอร่อย #\d{4}$/);
});

test('a stored shop name is cleaned on load', () => {
  const s = loadSave(store(JSON.stringify({ version: 2, shopName: '  ' + 'ข'.repeat(30) })));
  expect(Array.from(s.shopName ?? '')).toHaveLength(16);
  expect(loadSave(store(JSON.stringify({ version: 2, shopName: '   ' }))).shopName).toBeNull();
});

test('cleanShopName counts Thai letters with their marks as one character', () => {
  // 'ร้านของแฟน น่ารัก' is 17 code points but 13 visible characters
  expect(cleanShopName('ร้านของแฟน น่ารัก')).toBe('ร้านของแฟน น่ารัก');
  const long = cleanShopName('น่ารัก'.repeat(5)) ?? '';
  expect(long.endsWith('ั') || long.endsWith('่') || long.endsWith('้')).toBe(false);
});

test('language defaults to Thai, keeps a valid choice and ignores junk', () => {
  expect(defaultSave().lang).toBe('th');
  expect(loadSave(store(JSON.stringify({ version: 1, coins: 3 }))).lang).toBe('th');
  expect(loadSave(store(JSON.stringify({ version: 2, lang: 'en' }))).lang).toBe('en');
  expect(loadSave(store(JSON.stringify({ version: 2, lang: 'fr' }))).lang).toBe('th');
});

test('randomShopName can use another prefix', () => {
  expect(randomShopName(() => 0.5, 'Tasty Shop')).toMatch(/^Tasty Shop #\d{4}$/);
});

test('levels above an upgrade max are refunded: a 6-slot grill becomes 4 and pays back 385 + 615', () => {
  const s = loadSave(store(JSON.stringify({ version: 2, coins: 100, upgrades: { grillSlots: 4, plate2: 1 } })));
  expect(s.upgrades).toEqual({ grillSlots: 2, plate2: 1 });
  expect(s.coins).toBe(100 + 385 + 615);
});

test('first-time tips (the critic, the phone) are saved once seen; unknown ones are dropped', async () => {
  const { markTip } = await import('../../src/core/save');
  expect(defaultSave().tips).toEqual([]);
  const once = markTip(markTip(defaultSave(), 'critic'), 'critic');
  expect(once.tips).toEqual(['critic']);
  expect(loadSave(store(JSON.stringify({ ...defaultSave(), tips: ['phone', 'bogus', 'phone'] }))).tips).toEqual(['phone']);
});

test('v0.7.1: a save from before the All Star fix uploads its ranking row again (to clear the copied time)', () => {
  const raw = { ...defaultSave(), syncPending: false, contest: { ...defaultSave().contest, wins: 1, bestMs: 600000, allStarFixed: undefined, allStar: { ...defaultSave().contest.allStar, wins: 1, bestMs: 600000 } } };
  const s = loadSave(store(JSON.stringify(raw)));
  expect(s.contest.allStar.wins).toBe(0);
  expect(s.syncPending).toBe(true);
  // once fixed, loading again does not ask for another upload
  expect(loadSave(store(JSON.stringify({ ...s, syncPending: false }))).syncPending).toBe(false);
});

test('v0.7.1: the All Star champion picture won only by the copied stats goes back to the default', () => {
  const c = { ...defaultSave().contest, wins: 1, bestMs: 600000, allStarFixed: undefined, allStar: { ...defaultSave().contest.allStar, wins: 1, bestMs: 600000 } };
  expect(loadSave(store(JSON.stringify({ ...defaultSave(), avatar: 'allstar_champion', contest: c }))).avatar).toBeNull();
  // a real All Star champion keeps it
  const real = { ...c, allStar: { ...c.allStar, wins: 1, bestMs: 550000 } };
  expect(loadSave(store(JSON.stringify({ ...defaultSave(), avatar: 'allstar_champion', contest: real }))).avatar).toBe('allstar_champion');
});

test('v0.7.2: a normal champion uploads once more so the new normal board gets the time', () => {
  const c = { ...defaultSave().contest, wins: 1, bestMs: 600000, normalRanked: undefined };
  const s = loadSave(store(JSON.stringify({ ...defaultSave(), syncPending: false, contest: c })));
  expect(s.syncPending).toBe(true);
  expect(loadSave(store(JSON.stringify({ ...s, syncPending: false }))).syncPending).toBe(false);
  // no win, nothing to upload
  expect(loadSave(store(JSON.stringify({ ...defaultSave(), syncPending: false, contest: { ...defaultSave().contest, normalRanked: undefined } }))).syncPending).toBe(false);
});
