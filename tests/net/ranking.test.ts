import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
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
});

const online = () => {
  vi.doMock('../../src/net/config', () => ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k' }));
  // sign-in is broken on this device: reading the board must not depend on it
  vi.doMock('@supabase/supabase-js', () => ({ createClient: () => { throw new Error('auth broken'); } }));
};

test('the board is read without signing in', async () => {
  online();
  const fetchMock = vi.fn(async (url: string) => {
    void url;
    return new Response(JSON.stringify([{ id: 'a', name: 'ร้านแฟน', stars: 12, best_level: 5, endless_total: 0 }]), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  const r = await import('../../src/net/ranking');
  await expect(r.fetchTop('challenge')).resolves.toEqual([{ id: 'a', name: 'ร้านแฟน', value: 12, best_level: 5 }]);
  const url = String(fetchMock.mock.calls[0][0]);
  expect(url).toContain('https://x.supabase.co/rest/v1/shops?');
  expect(url).toContain('stars=gt.0');
});

test('own rank comes from the row count ahead', async () => {
  online();
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 200, headers: { 'Content-Range': '*/3' } })));
  const store = await import('../../src/saveStore');
  store.updateSave((s) => ({ ...s, shopName: 'ร้าน', stars: { 1: 3 } }));
  const r = await import('../../src/net/ranking');
  await expect(r.fetchMyRank('challenge')).resolves.toBe(4);
});

test('a failed read says why', async () => {
  online();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"message":"JWT expired"}', { status: 401 })));
  const r = await import('../../src/net/ranking');
  await expect(r.fetchTop('endless')).resolves.toBeNull();
  expect(r.lastRankingError()).toBe('HTTP 401 JWT expired');
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
  await expect(r.fetchTop('endless')).resolves.toBeNull();
  expect(r.lastRankingError()).toBe('Failed to fetch');
});
