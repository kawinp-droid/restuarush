import { isOutdated } from '../core/version';
import { t } from '../i18n';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './config';

/**
 * Version gate: Supabase holds the version everyone must be on (table app_version, row id 1).
 * A copy older than that is covered by a wall telling the player to close and reopen the app,
 * which loads the new version. No answer (offline, table missing) never blocks play.
 */
const TIMEOUT_MS = 8000;
/** Coming back to the app checks again, but not more often than this. */
const RECHECK_MS = 30000;

let lastCheck = 0;
let wall: HTMLDivElement | null = null;

async function requiredVersion(): Promise<string | null> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_version?select=version&id=eq.1`, {
      headers: { apikey: SUPABASE_ANON_KEY },
      cache: 'no-store',
      signal: abort.signal,
    });
    if (!r.ok) return null;
    const rows: unknown = await r.json();
    const v = Array.isArray(rows) ? (rows[0] as { version?: unknown } | undefined)?.version : undefined;
    return typeof v === 'string' ? v : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function showWall(required: string): void {
  if (wall) return;
  wall = document.createElement('div');
  wall.id = 'update-wall';
  wall.style.cssText = 'position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;'
    + 'gap:14px;padding:24px;text-align:center;background:#1a1430;color:#fff;font:700 26px Kanit,sans-serif;touch-action:none';
  const line = (s: string, css: string) => {
    const d = document.createElement('div');
    d.textContent = s;
    d.style.cssText = css;
    wall!.appendChild(d);
  };
  line(t('update.title', { v: required }), 'font-size:34px;color:#ff7eb6');
  line(t('update.body'), 'font-size:24px');
  line(t('update.current', { v: __VERSION__ }), 'font-weight:400;font-size:16px;color:#c9bdf0');
  // swallow every tap so nothing under the wall can be pressed
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click']) {
    wall.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
  }
  document.body.appendChild(wall);
  // fetch the new version now so reopening the app picks it up
  void navigator.serviceWorker?.getRegistration().then((reg) => reg?.update()).catch(() => undefined);
}

async function check(): Promise<void> {
  if (wall || SUPABASE_URL === '' || Date.now() - lastCheck < RECHECK_MS) return;
  lastCheck = Date.now();
  const required = await requiredVersion();
  if (required && isOutdated(__VERSION__, required)) showWall(required.trim());
}

/** Check on launch and each time the app comes back to the front. */
export function startVersionGate(): void {
  void check();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void check();
  });
}
