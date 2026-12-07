import { describe, expect, it } from 'vitest';
import { hasProgress, markSynced, resolveSync, stampSave } from '../../src/core/cloudSync';
import { defaultSave, loadSave, type SaveData } from '../../src/core/save';

const played = (over: Partial<SaveData> = {}): SaveData => ({ ...defaultSave(), stars: { 1: 3, 2: 2 }, coins: 300, ...over });

describe('resolveSync', () => {
  it('no cloud row: push', () => {
    expect(resolveSync(played({ savedAt: 5, syncedAt: null }), null)).toBe('push');
  });
  it('neither side changed: nothing', () => {
    expect(resolveSync(played({ savedAt: 5, syncedAt: 5 }), played({ savedAt: 5, syncedAt: 5 }))).toBe('none');
  });
  it('only local changed: push', () => {
    expect(resolveSync(played({ savedAt: 9, syncedAt: 5 }), played({ savedAt: 5, syncedAt: 5 }))).toBe('push');
  });
  it('only cloud changed: pull', () => {
    expect(resolveSync(played({ savedAt: 5, syncedAt: 5 }), played({ savedAt: 8, syncedAt: 8 }))).toBe('pull');
  });
  it('both changed and this device has progress: ask', () => {
    expect(resolveSync(played({ savedAt: 9, syncedAt: 5 }), played({ savedAt: 8, syncedAt: 8 }))).toBe('ask');
  });
  it('a different save on a device that has progress: ask, never overwrite', () => {
    expect(resolveSync(played({ savedAt: 9, syncedAt: null }), played({ savedAt: 3, syncedAt: 3 }))).toBe('ask');
  });
  it('a fresh device logging in takes the cloud save', () => {
    expect(resolveSync({ ...defaultSave(), savedAt: 2, syncedAt: null }, played({ savedAt: 8, syncedAt: 8 }))).toBe('pull');
  });
});

describe('hasProgress', () => {
  it('a new save has none; a star or an endless round counts', () => {
    expect(hasProgress(defaultSave())).toBe(false);
    expect(hasProgress({ ...defaultSave(), coins: 50 })).toBe(false);
    expect(hasProgress({ ...defaultSave(), stars: { 1: 1 } })).toBe(true);
    expect(hasProgress({ ...defaultSave(), endless: { rounds: 1, totalEarned: 10, bestRound: 10 } })).toBe(true);
  });
});

describe('markSynced and stampSave', () => {
  it('marking synced keeps savedAt and is not a change', () => {
    const s = played({ savedAt: 7, syncedAt: 2 });
    const m = markSynced(s);
    expect(m.syncedAt).toBe(7);
    expect(m.savedAt).toBe(7);
    expect(stampSave(s, m, 100).savedAt).toBe(7);
    expect(resolveSync(stampSave(s, m, 100), m)).toBe('none');
  });
  it('a real change is stamped with the time', () => {
    const s = played({ savedAt: 7, syncedAt: 7 });
    expect(stampSave(s, { ...s, coins: 999 }, 100).savedAt).toBe(100);
  });
  it('a ranking flag alone is not a change', () => {
    const s = played({ savedAt: 7, syncedAt: 7 });
    expect(stampSave(s, { ...s, syncPending: true }, 100).savedAt).toBe(7);
  });
  it('old saves parse with savedAt 0 and never synced', () => {
    const s = loadSave({ getItem: () => JSON.stringify({ version: 2, coins: 5 }) });
    expect(s.savedAt).toBe(0);
    expect(s.syncedAt).toBe(null);
  });
});
