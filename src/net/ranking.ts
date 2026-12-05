import type { SupabaseClient } from '@supabase/supabase-js';
import { getSave, updateSave } from '../saveStore';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config';
import { myRankFilter, shopRow, type Board, type ShopRow } from './rankingRows';

export interface RankRow { id: string; name: string; value: number; best_level: number }

const TIMEOUT_MS = 8000;
const COLUMN: Record<Board, 'stars' | 'endless_total'> = { challenge: 'stars', endless: 'endless_total' };

let clientP: Promise<SupabaseClient> | null = null;
let syncing: Promise<boolean> | null = null;

export function rankingEnabled(): boolean {
  return SUPABASE_URL !== '' && SUPABASE_ANON_KEY !== '';
}

function withTimeout<T>(p: PromiseLike<T>): Promise<T> {
  return Promise.race([
    Promise.resolve(p),
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS)),
  ]);
}

/** The client is loaded on first use so the game never downloads it while Ranking is off. */
function client(): Promise<SupabaseClient> {
  if (!clientP) {
    clientP = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'restuarush.auth' } }));
    clientP.catch(() => { clientP = null; });
  }
  return clientP;
}

/** This device's anonymous user id, signing in the first time. */
async function userId(sb: SupabaseClient): Promise<string> {
  const { data } = await withTimeout(sb.auth.getSession());
  if (data.session) return data.session.user.id;
  const r = await withTimeout(sb.auth.signInAnonymously());
  if (r.error || !r.data.user) throw r.error ?? new Error('no user');
  return r.data.user.id;
}

/** Id of this device's shop, or null when Ranking is off or unreachable. */
export async function myShopId(): Promise<string | null> {
  if (!rankingEnabled()) return null;
  try {
    return await userId(await client());
  } catch {
    return null;
  }
}

const same = (a: ShopRow | null, b: ShopRow | null): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Upload this shop's row when the save says it changed. Never throws; false = try again later. */
export function syncShop(): Promise<boolean> {
  if (!rankingEnabled()) return Promise.resolve(false);
  if (!getSave().syncPending) return Promise.resolve(true);
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      const row = shopRow(getSave());
      if (!row) return false;
      const sb = await client();
      const id = await userId(sb);
      const { error } = await withTimeout(sb.from('shops').upsert({ id, ...row }));
      if (error) return false;
      // a round that finished while we were uploading keeps the flag for the next sync
      updateSave((s) => (same(shopRow(s), row) ? { ...s, syncPending: false } : s));
      return true;
    } catch {
      return false;
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

/** Top shops on a board (only those with a score), or null when off / offline. */
export async function fetchTop(board: Board, limit = 50): Promise<RankRow[] | null> {
  if (!rankingEnabled()) return null;
  try {
    const sb = await client();
    let q = sb.from('shops').select('id,name,stars,best_level,endless_total').gt(COLUMN[board], 0);
    q = board === 'challenge'
      ? q.order('stars', { ascending: false }).order('best_level', { ascending: false })
      : q.order('endless_total', { ascending: false });
    const { data, error } = await withTimeout(q.order('updated_at', { ascending: true }).limit(limit));
    if (error || !data) return null;
    return data.map((r) => ({ id: r.id as string, name: r.name as string, value: Number(r[COLUMN[board]]), best_level: Number(r.best_level) }));
  } catch {
    return null;
  }
}

/** This shop's place on a board (1 = first), from the local save; null when off / offline / unnamed. */
export async function fetchMyRank(board: Board): Promise<number | null> {
  if (!rankingEnabled()) return null;
  try {
    const me = shopRow(getSave());
    if (!me) return null;
    const sb = await client();
    const { count, error } = await withTimeout(sb.from('shops').select('id', { count: 'exact', head: true }).or(myRankFilter(board, me)));
    if (error || count === null) return null;
    return count + 1;
  } catch {
    return null;
  }
}
