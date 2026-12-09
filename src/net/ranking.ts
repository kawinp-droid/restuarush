import type { SupabaseClient } from '@supabase/supabase-js';
import { getSave, updateSave } from '../saveStore';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config';
import { myRankFilter, shopRow, type Board, type ShopRow } from './rankingRows';

/** `champion`: the shop has won the chef contest (its row has a contest time). */
export interface RankRow { id: string; name: string; value: number; best_level: number; avatar: string | null; champion: boolean }

const TIMEOUT_MS = 12000;
const AUTH_KEY = 'restuarush.auth';
const COLUMN: Record<Board, 'stars' | 'endless_total' | 'contest_ms'> = { challenge: 'stars', endless: 'endless_total', contest: 'contest_ms' };

let clientP: Promise<SupabaseClient> | null = null;
let syncing: Promise<boolean> | null = null;
/** False once the server says `shops` has no `avatar` column (before the v0.4.0 SQL is run). */
let avatarColumn = true;
/** False once the server says `shops` has no `contest_ms` column (before the v0.5.0 SQL is run). */
let contestColumn = true;

/** A PostgREST / Postgres reply meaning a column the client named does not exist. */
function missingColumn(e: { code?: string; message?: string } | null | undefined): boolean {
  return !!e && (e.code === 'PGRST204' || e.code === '42703' || /avatar|contest_ms/i.test(e.message ?? ''));
}

/** Which optional column a missing-column reply names (the newer one when it does not say). */
function whichColumn(e: { message?: string } | null | undefined): 'avatar' | 'contest_ms' {
  return /avatar/i.test(e?.message ?? '') && !/contest_ms/i.test(e?.message ?? '') ? 'avatar' : 'contest_ms';
}

export function rankingEnabled(): boolean {
  return SUPABASE_URL !== '' && SUPABASE_ANON_KEY !== '';
}

export function withTimeout<T>(p: PromiseLike<T>): Promise<T> {
  return Promise.race([
    Promise.resolve(p),
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS)),
  ]);
}

/** The client is loaded on first use so the game never downloads it while Ranking is off. */
export function client(): Promise<SupabaseClient> {
  if (!clientP) {
    clientP = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: AUTH_KEY } }));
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

/** The signed-in user id the client keeps in localStorage, read without any network call. */
function storedUserId(): string | null {
  try {
    const raw = JSON.parse(localStorage.getItem(AUTH_KEY) ?? 'null') as { user?: { id?: string } } | null;
    return raw?.user?.id ?? null;
  } catch {
    return null;
  }
}

/** Id of this device's shop, or null when Ranking is off or unreachable. */
export async function myShopId(): Promise<string | null> {
  if (!rankingEnabled()) return null;
  const stored = storedUserId();
  if (stored) return stored;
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
      const upload = async () => {
        const { avatar, contest_ms, ...rest } = row;
        const send = async () => withTimeout(sb.from('shops').upsert({
          id: await userId(sb), ...rest, ...(avatarColumn ? { avatar } : {}),
          // null too: v0.7.1 cleared the All Star time v0.7.0 copied from the normal run, and the board must follow
          ...(contestColumn ? { contest_ms } : {}),
        }));
        let r = await send();
        // a server without the newer columns: drop the one it names and send again (at most twice)
        for (let i = 0; i < 2 && r.error && (avatarColumn || contestColumn) && missingColumn(r.error); i++) {
          if (whichColumn(r.error) === 'avatar' && avatarColumn) avatarColumn = false;
          else if (contestColumn) contestColumn = false;
          else avatarColumn = false;
          r = await send();
        }
        return r;
      };
      let { error } = await upload();
      if (error && isAuthError(error)) {
        // an expired or broken sign-in: renew it, and as a last resort start a fresh one
        const refreshed = await withTimeout(sb.auth.refreshSession()).catch(() => null);
        if (!refreshed || refreshed.error) await sb.auth.signOut({ scope: 'local' }).catch(() => undefined);
        ({ error } = await upload());
      }
      if (error) {
        lastSyncError = describe(error);
        return false;
      }
      lastSyncError = '';
      // a round that finished while we were uploading keeps the flag for the next sync
      updateSave((s) => (same(shopRow(s), row) ? { ...s, syncPending: false } : s));
      return true;
    } catch (e) {
      lastSyncError = describe(e);
      return false;
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

let lastSyncError = '';
/** Why this shop's score did not upload last time ('' when it did). */
export function lastSyncFailure(): string {
  return lastSyncError;
}

function describe(e: unknown): string {
  const o = e as { status?: number; code?: string; message?: string } | null;
  return [o?.status, o?.code, o?.message ?? String(e)].filter(Boolean).join(' ').slice(0, 120);
}

function isAuthError(e: { code?: string; message?: string; status?: number }): boolean {
  return e.status === 401 || e.code === 'PGRST301' || e.code === 'PGRST303' || /jwt|token|auth/i.test(e.message ?? '');
}

/** Why the last board read failed (shown small on the Ranking page to diagnose a phone). */
let lastError = '';
export function lastRankingError(): string {
  return lastError;
}

/**
 * Board reads are plain public REST calls with the publishable key. They never wait on sign-in:
 * a stuck or broken anonymous session on one phone must not hide the ranking.
 */
async function rest(query: string, head = false, quiet = false): Promise<Response | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    const res = await fetch(`${SUPABASE_URL}/rest/v1/shops?${query}`, {
      method: head ? 'HEAD' : 'GET',
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, ...(head ? { Prefer: 'count=exact' } : {}) },
      signal: ctrl.signal,
    }).finally(() => clearTimeout(timer));
    if (!res.ok) {
      if (quiet) return res;
      let detail = '';
      try { detail = ((await res.json()) as { message?: string }).message ?? ''; } catch { /* no body */ }
      lastError = `HTTP ${res.status}${detail ? ` ${detail}` : ''}`.slice(0, 120);
      return null;
    }
    lastError = '';
    return res;
  } catch (e) {
    lastError = e instanceof Error && e.name === 'AbortError' ? 'timeout' : String((e as Error)?.message ?? e).slice(0, 120);
    return null;
  }
}

/** Top shops on a board (only those with a score), or null when off / offline. */
export async function fetchTop(board: Board, limit = 50): Promise<RankRow[] | null> {
  if (!rankingEnabled()) return null;
  if (board === 'contest' && !contestColumn) return [];
  const col = COLUMN[board];
  const order = board === 'challenge' ? 'stars.desc,best_level.desc,updated_at.asc'
    : board === 'endless' ? 'endless_total.desc,updated_at.asc' : 'contest_ms.asc,updated_at.asc';
  const filter = board === 'contest' ? 'contest_ms=not.is.null' : `${col}=gt.0`;
  const query = (cols: string) => `select=${cols}&${filter}&order=${order}&limit=${limit}`;
  const cols = () => ['id,name,stars,best_level,endless_total', ...(avatarColumn ? ['avatar'] : []), ...(contestColumn ? ['contest_ms'] : [])].join(',');
  let res: Response | null = null;
  // 400 = a newer column is missing on the server: drop it (newest first) and read the older row shape
  for (let i = 0; i < 3; i++) {
    const optional = avatarColumn || contestColumn;
    res = await rest(query(cols()), false, optional);
    if (!res || res.ok || res.status !== 400 || !optional) break;
    let msg = '';
    try { msg = ((await res.json()) as { message?: string }).message ?? ''; } catch { /* no body */ }
    if (whichColumn({ message: msg }) === 'avatar' && avatarColumn) avatarColumn = false;
    else if (contestColumn) contestColumn = false;
    else avatarColumn = false;
    res = null;
    if (board === 'contest' && !contestColumn) return [];
  }
  if (res && !res.ok) {
    let detail = '';
    try { detail = ((await res.json()) as { message?: string }).message ?? ''; } catch { /* no body */ }
    lastError = `HTTP ${res.status}${detail ? ` ${detail}` : ''}`.slice(0, 120);
    return null;
  }
  if (!res) return null;
  try {
    const data = (await res.json()) as Record<string, unknown>[];
    return data.map((r) => ({
      id: r.id as string, name: r.name as string, value: Number(r[col]), best_level: Number(r.best_level),
      avatar: typeof r.avatar === 'string' ? r.avatar : null, champion: typeof r.contest_ms === 'number' && r.contest_ms > 0,
    }));
  } catch {
    lastError = 'bad reply';
    return null;
  }
}

/** This shop's place on a board (1 = first), from the local save; null when off / offline / unnamed. */
export async function fetchMyRank(board: Board): Promise<number | null> {
  if (!rankingEnabled()) return null;
  const me = shopRow(getSave());
  if (!me) return null;
  if (board === 'contest' && (me.contest_ms === null || !contestColumn)) return null;
  const res = await rest(`select=id&or=(${encodeURIComponent(myRankFilter(board, me))})`, true);
  const total = res?.headers.get('Content-Range')?.split('/')[1];
  if (!total || total === '*') return null;
  return Number(total) + 1;
}
