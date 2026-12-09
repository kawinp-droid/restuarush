import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { markSynced, resolveSync, withContestFrom } from '../core/cloudSync';
import { defaultSave, loadSave, type SaveData } from '../core/save';
import { getSave, onSaveChange, replaceSave, updateSave } from '../saveStore';
import { GOOGLE_LOGIN } from './config';
import { client, rankingEnabled, withTimeout } from './ranking';

const PUSH_DELAY_MS = 3000;

const TEST_KEY = 'restuarush.loginTest';

/**
 * Before login is open to everyone, opening the game once with `?login=1` turns it on for that
 * browser (kept in localStorage, so the return from Google still has it); `?login=0` turns it off.
 */
function loginTest(): boolean {
  try {
    const q = new URLSearchParams(location.search).get('login');
    if (q === '1') localStorage.setItem(TEST_KEY, '1');
    if (q === '0') localStorage.removeItem(TEST_KEY);
    return localStorage.getItem(TEST_KEY) === '1';
  } catch {
    return false;
  }
}

export function loginEnabled(): boolean {
  return (GOOGLE_LOGIN || loginTest()) && rankingEnabled();
}

/** Messenger, Facebook, Instagram, LINE and similar in-app browsers, where Google blocks login. */
export function inAppBrowser(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): boolean {
  return /FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|Line\/|MicroMessenger|KAKAOTALK/i.test(ua);
}

/** The page address Google sends the player back to (no query or hash). */
const returnUrl = (): string => `${location.origin}${location.pathname}`;

async function session(sb: SupabaseClient): Promise<Session | null> {
  const { data } = await withTimeout(sb.auth.getSession());
  return data.session;
}

const isGoogle = (s: Session | null): s is Session => !!s && !s.user.is_anonymous;

/**
 * Google login. The anonymous player is linked to the Google account, keeping the same id and
 * ranking row. Goes to Google and comes back to the game.
 */
export async function loginGoogle(): Promise<void> {
  const sb = await client();
  const s = await session(sb);
  if (s && s.user.is_anonymous) {
    const { error } = await sb.auth.linkIdentity({ provider: 'google', options: { redirectTo: returnUrl() } });
    if (!error) return;
  }
  await signInOther(sb);
}

/** The Google account already belongs to another player (logged in on another device): become that player. */
async function signInOther(sb: SupabaseClient): Promise<void> {
  const s = await session(sb).catch(() => null);
  if (s && s.user.is_anonymous) {
    // this device's anonymous row would stay on the board as a second copy of the shop
    await withTimeout(sb.from('shops').delete().eq('id', s.user.id)).catch(() => undefined);
    updateSave((d) => ({ ...d, syncPending: true }));
  }
  await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: returnUrl() } });
}

/** Log out: the save stays in the cloud and this device starts fresh. */
export async function logout(): Promise<void> {
  const sb = await client();
  await withTimeout(pushSave()).catch(() => undefined);
  await sb.auth.signOut({ scope: 'local' }).catch(() => undefined);
  replaceSave({ ...defaultSave(), lang: getSave().lang, muted: getSave().muted, musicMuted: getSave().musicMuted, tutorials: getSave().tutorials });
}

/** The Google account's email, or null when not logged in. */
export async function accountEmail(): Promise<string | null> {
  if (!loginEnabled()) return null;
  try {
    const s = await session(await client());
    return isGoogle(s) ? (s.user.email ?? '') : null;
  } catch {
    return null;
  }
}

let pushing: Promise<boolean> | null = null;

/** Upload this device's save to the logged-in account. False when not logged in or offline. */
export function pushSave(): Promise<boolean> {
  if (!loginEnabled()) return Promise.resolve(false);
  if (pushing) return pushing;
  pushing = (async () => {
    try {
      const sb = await client();
      const s = await session(sb);
      if (!isGoogle(s)) return false;
      const data = markSynced(getSave());
      const { error } = await withTimeout(sb.from('saves').upsert({ id: s.user.id, data, updated_at: new Date().toISOString() }));
      if (error) return false;
      // a change made while uploading keeps its newer savedAt, so it goes up next time
      updateSave((d) => (d.savedAt === data.savedAt ? markSynced(d) : d));
      return true;
    } catch {
      return false;
    } finally {
      pushing = null;
    }
  })();
  return pushing;
}

let timer: ReturnType<typeof setTimeout> | null = null;
let watching = false;

/** Push a few seconds after play changes the save, and when the page is hidden. */
function watchSave(): void {
  if (watching) return;
  watching = true;
  onSaveChange(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = null; void pushSave(); }, PUSH_DELAY_MS);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && timer) {
      clearTimeout(timer);
      timer = null;
      void pushSave();
    }
  });
}

/** A Google (not anonymous) sign-in kept on this device, read without loading the client. */
function storedGoogle(): boolean {
  try {
    const raw = JSON.parse(localStorage.getItem('restuarush.auth') ?? 'null') as { user?: { is_anonymous?: boolean } } | null;
    return raw?.user?.is_anonymous === false;
  } catch {
    return false;
  }
}

/** True when the address bar holds a reply from the Google login. */
export function oauthReturn(): boolean {
  return /[#&?](access_token|error_code|error|code)=/.test(location.href);
}

export type BootSync = 'none' | 'pulled' | 'pushed' | { ask: SaveData };

/**
 * On opening the game: finish a Google return, then bring this device and the cloud into line.
 * `{ ask }` means both changed and this device has progress: the player picks (keepCloud / keepLocal).
 */
export async function syncOnBoot(): Promise<BootSync> {
  if (!loginEnabled()) return 'none';
  const returning = oauthReturn();
  if (!returning && !storedGoogle()) return 'none';
  try {
    const failed = returning ? new URLSearchParams(location.hash.slice(1) || location.search).get('error_code') : null;
    const sb = await client();
    // getSession waits for the client to read the tokens from the address bar
    const s = await session(sb);
    if (returning) history.replaceState(null, '', returnUrl());
    if (failed === 'identity_already_exists') {
      await signInOther(sb);
      return 'none';
    }
    if (!isGoogle(s)) return 'none';
    watchSave();
    const { data, error } = await withTimeout(sb.from('saves').select('data').eq('id', s.user.id).maybeSingle());
    if (error) return 'none';
    const cloud = data ? loadSave({ getItem: () => JSON.stringify((data as { data: unknown }).data) }) : null;
    switch (resolveSync(getSave(), cloud)) {
      case 'push': return (await pushSave()) ? 'pushed' : 'none';
      case 'pull': keepCloud(cloud!); return 'pulled';
      case 'ask': return { ask: cloud! };
      default: return 'none';
    }
  } catch {
    return 'none';
  }
}

/** The player picked the cloud save. */
export function keepCloud(cloud: SaveData): void {
  // a contest win on this device is never lost by taking the cloud save
  replaceSave({ ...markSynced(withContestFrom(cloud, getSave())), syncPending: true });
}

/** The player picked this device's save: it replaces the cloud one. */
export async function keepLocal(cloud?: SaveData): Promise<void> {
  // mark this device as changed so the push wins, then push; a contest win in the cloud is kept
  updateSave((d) => ({ ...(cloud ? withContestFrom(d, cloud) : d), syncedAt: null }));
  await pushSave();
}
