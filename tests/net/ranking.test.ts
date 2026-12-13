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

const CHEF = { gender: 'f', hairStyle: 0, hairColor: '#ffffff', eyeColor: '#ffffff' };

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
  await expect(r.fetchTop('challenge')).resolves.toEqual([{ id: 'a', name: 'ร้านแฟน', value: 12, best_level: 5, avatar: null, champion: false, chef: CHEF }]);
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

test('before the avatar column exists, the board falls back to the old row shape', async () => {
  online();
  const fetchMock = vi.fn(async (url: string) => (url.includes('avatar,')
    ? new Response('{"code":"42703","message":"column shops.avatar does not exist"}', { status: 400 })
    : new Response(JSON.stringify([{ id: 'a', name: 'ร้านแฟน', stars: 12, best_level: 5, endless_total: 0 }]), { status: 200 })));
  vi.stubGlobal('fetch', fetchMock);
  const r = await import('../../src/net/ranking');
  await expect(r.fetchTop('challenge')).resolves.toEqual([{ id: 'a', name: 'ร้านแฟน', value: 12, best_level: 5, avatar: null, champion: false, chef: CHEF }]);
  expect(r.lastRankingError()).toBe('');
  // later reads skip the avatar column
  await r.fetchTop('challenge');
  expect(String(fetchMock.mock.calls[2][0])).not.toContain('avatar,');
});

test('before the avatar column exists, the score still uploads without it', async () => {
  vi.doMock('../../src/net/config', () => ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k' }));
  const sent: Record<string, unknown>[] = [];
  vi.doMock('@supabase/supabase-js', () => ({
    createClient: () => ({
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
      from: () => ({
        upsert: async (row: Record<string, unknown>) => {
          sent.push(row);
          return { error: 'avatar' in row ? { code: 'PGRST204', message: "Could not find the 'avatar' column of 'shops'" } : null };
        },
      }),
    }),
  }));
  const store = await import('../../src/saveStore');
  store.updateSave((s) => ({ ...s, shopName: 'ร้าน', avatar: 'customer_2', stars: { 1: 3 }, syncPending: true }));
  const r = await import('../../src/net/ranking');
  await expect(r.syncShop()).resolves.toBe(true);
  // no All Star time: an empty contest_ms goes up, so a time copied by v0.7.0 leaves the board
  expect(sent[sent.length - 1]).toEqual({ id: 'u1', name: 'ร้าน', stars: 3, best_level: 1, endless_total: 0, contest_ms: null, contest_normal_ms: null, avatar_config: CHEF });
  expect(store.getSave().syncPending).toBe(false);
});

test('upload falls back to the old row when the server has no contest_ms column', async () => {
  vi.doMock('../../src/net/config', () => ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k' }));
  const sent: Record<string, unknown>[] = [];
  vi.doMock('@supabase/supabase-js', () => ({
    createClient: () => ({
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
      from: () => ({
        upsert: async (row: Record<string, unknown>) => {
          sent.push(row);
          return { error: 'contest_ms' in row ? { code: 'PGRST204', message: "Could not find the 'contest_ms' column of 'shops'" } : null };
        },
      }),
    }),
  }));
  const store = await import('../../src/saveStore');
  store.updateSave((s) => ({ ...s, shopName: 'ร้าน', avatar: 'customer_2', stars: { 1: 3 }, syncPending: true, contest: { ...s.contest, wins: 1, bestMs: 800000 } }));
  const r = await import('../../src/net/ranking');
  await expect(r.syncShop()).resolves.toBe(true);
  // the avatar still goes up; only the missing column is dropped
  expect(sent[sent.length - 1]).toEqual({ id: 'u1', name: 'ร้าน', stars: 3, best_level: 1, endless_total: 0, avatar: 'customer_2', contest_normal_ms: 800000, avatar_config: CHEF });
  expect(store.getSave().syncPending).toBe(false);
});

test('fetchTop(contest) without the column returns an empty board, not an error', async () => {
  online();
  const fetchMock = vi.fn(async (url: string) => (url.includes('contest_ms')
    ? new Response('{"code":"42703","message":"column shops.contest_ms does not exist"}', { status: 400 })
    : new Response(JSON.stringify([{ id: 'a', name: 'ร้านแฟน', stars: 12, best_level: 5, endless_total: 0, avatar: null }]), { status: 200 })));
  vi.stubGlobal('fetch', fetchMock);
  const r = await import('../../src/net/ranking');
  await expect(r.fetchTop('contest')).resolves.toEqual([]);
  // the other boards still read, without the contest column
  await expect(r.fetchTop('challenge')).resolves.toEqual([{ id: 'a', name: 'ร้านแฟน', value: 12, best_level: 5, avatar: null, champion: false, chef: CHEF }]);
});

test('fetchTop(contest) lists the fastest champions first, value in ms', async () => {
  online();
  const fetchMock = vi.fn(async (url: string) => {
    void url;
    return new Response(JSON.stringify([{ id: 'a', name: 'เร็ว', stars: 900, best_level: 300, endless_total: 0, avatar: null, contest_ms: 700000 }]), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  const r = await import('../../src/net/ranking');
  await expect(r.fetchTop('contest')).resolves.toEqual([{ id: 'a', name: 'เร็ว', value: 700000, best_level: 300, avatar: null, champion: true, chef: CHEF }]);
  const url = String(fetchMock.mock.calls[0][0]);
  expect(url).toContain('contest_ms=not.is.null');
  expect(url).toContain('order=contest_ms.asc,updated_at.asc');
});

test('fetchTop(contestNormal) reads the normal contest column, fastest first', async () => {
  online();
  const fetchMock = vi.fn(async (url: string) => {
    void url;
    return new Response(JSON.stringify([{ id: 'a', name: 'ปกติ', stars: 900, best_level: 300, endless_total: 0, avatar: null, contest_ms: null, contest_normal_ms: 650000 }]), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  const r = await import('../../src/net/ranking');
  // a normal champion wears the cup too
  await expect(r.fetchTop('contestNormal')).resolves.toEqual([{ id: 'a', name: 'ปกติ', value: 650000, best_level: 300, avatar: null, champion: true, chef: CHEF }]);
  const url = String(fetchMock.mock.calls[0][0]);
  expect(url).toContain('contest_normal_ms=not.is.null');
  expect(url).toContain('order=contest_normal_ms.asc,updated_at.asc');
});

test('before the v0.7.2 SQL, the normal board is empty and the other boards still read', async () => {
  online();
  const fetchMock = vi.fn(async (url: string) => (url.includes('contest_normal_ms')
    ? new Response('{"code":"42703","message":"column shops.contest_normal_ms does not exist"}', { status: 400 })
    : new Response(JSON.stringify([{ id: 'a', name: 'ร้าน', stars: 12, best_level: 5, endless_total: 0, avatar: null, contest_ms: 700000 }]), { status: 200 })));
  vi.stubGlobal('fetch', fetchMock);
  const r = await import('../../src/net/ranking');
  await expect(r.fetchTop('contestNormal')).resolves.toEqual([]);
  await expect(r.fetchTop('contest')).resolves.toEqual([{ id: 'a', name: 'ร้าน', value: 700000, best_level: 5, avatar: null, champion: true, chef: CHEF }]);
});

test('before the v0.7.2 SQL, the upload drops only the normal contest column', async () => {
  vi.doMock('../../src/net/config', () => ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'k' }));
  const sent: Record<string, unknown>[] = [];
  vi.doMock('@supabase/supabase-js', () => ({
    createClient: () => ({
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
      from: () => ({
        upsert: async (row: Record<string, unknown>) => {
          sent.push(row);
          return { error: 'contest_normal_ms' in row ? { code: 'PGRST204', message: "Could not find the 'contest_normal_ms' column of 'shops'" } : null };
        },
      }),
    }),
  }));
  const store = await import('../../src/saveStore');
  store.updateSave((s) => ({ ...s, shopName: 'ร้าน', stars: { 1: 3 }, syncPending: true, contest: { ...s.contest, wins: 1, bestMs: 800000 } }));
  const r = await import('../../src/net/ranking');
  await expect(r.syncShop()).resolves.toBe(true);
  expect(sent[sent.length - 1]).toEqual({ id: 'u1', name: 'ร้าน', stars: 3, best_level: 1, endless_total: 0, avatar: null, contest_ms: null, avatar_config: CHEF });
});
