import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => {
  vi.resetModules();
  vi.doUnmock('../../src/net/config');
  vi.doUnmock('@supabase/supabase-js');
});

test('with no Supabase URL or key, ranking is off and nothing throws', async () => {
  vi.doMock('../../src/net/config', () => ({ SUPABASE_URL: '', SUPABASE_ANON_KEY: '' }));
  const r = await import('../../src/net/ranking');
  expect(r.rankingEnabled()).toBe(false);
  await expect(r.syncShop()).resolves.toBe(false);
  await expect(r.fetchTop('challenge')).resolves.toBeNull();
  await expect(r.fetchMyRank('endless')).resolves.toBeNull();
});

test('a failing client resolves false and keeps the sync pending', async () => {
  vi.doMock('../../src/net/config', () => ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k' }));
  vi.doMock('@supabase/supabase-js', () => ({ createClient: () => { throw new Error('offline'); } }));
  const store = await import('../../src/saveStore');
  store.updateSave((s) => ({ ...s, shopName: 'ร้าน', syncPending: true }));
  const r = await import('../../src/net/ranking');
  expect(r.rankingEnabled()).toBe(true);
  await expect(r.syncShop()).resolves.toBe(false);
  expect(store.getSave().syncPending).toBe(true);
  await expect(r.fetchTop('endless')).resolves.toBeNull();
});
