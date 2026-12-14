import { isOutdated } from '../core/version';
import { t } from '../i18n';

/**
 * Version gate: every build publishes version.json next to the game, so the live site always says
 * which version is current. A copy older than that is covered by a wall telling the player to close
 * and reopen the app, which loads the new version. No answer (offline, dev server) never blocks play.
 */
const TIMEOUT_MS = 8000;
/** Coming back to the app checks again, but not more often than this. */
const RECHECK_MS = 30000;

/** The art cache of the running version (named in vite.config.ts); older versions' caches are dropped below. */
const ART_CACHE = `art-${__VERSION__}`;

/** Drop art caches of other versions so they do not pile up on the phone; the running version's stays. */
async function dropOldArtCaches(): Promise<void> {
  try {
    if (!('caches' in window)) return;
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('art-') && k !== ART_CACHE).map((k) => caches.delete(k)));
  } catch {
    // never mind: an old cache is only wasted space
  }
}

let lastCheck = 0;
let wall: HTMLDivElement | null = null;

async function requiredVersion(): Promise<string | null> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    // the query string keeps any cache from answering with an old copy
    const r = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store', signal: abort.signal });
    if (!r.ok) return null;
    const body = (await r.json()) as { version?: unknown } | null;
    return typeof body?.version === 'string' ? body.version : null;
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
  const now = document.createElement('button');
  now.textContent = t('update.now');
  now.style.cssText = 'font:700 24px Kanit,sans-serif;color:#fff;background:#3fbf6a;border:3px solid #2a1430;border-radius:18px;padding:8px 34px';
  wall.appendChild(now);
  line(t('update.current', { v: __VERSION__ }), 'font-weight:400;font-size:16px;color:#c9bdf0');
  // swallow every tap so nothing under the wall can be pressed; the button is the one way out
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click']) {
    wall.addEventListener(ev, (e) => {
      if (e.target === now) {
        if (e.type === 'click') void forceUpdate(now);
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    }, { passive: false });
  }
  document.body.appendChild(wall);
  // fetch the new version now: once it takes over, the page reloads into it (see startVersionGate)
  updateWorker();
}

/**
 * The way out when the new version will not install by itself: drop the service worker and every
 * stored copy of the game's files, then load the game fresh from the site. The save lives in
 * localStorage, which this leaves alone.
 */
async function forceUpdate(btn: HTMLButtonElement): Promise<void> {
  btn.disabled = true;
  btn.textContent = t('update.busy');
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
    if ('caches' in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
  } catch {
    // reload anyway: the site answers with the new version whenever the worker is out of the way
  }
  location.reload();
}

/** Ask the service worker to look for a new version of the game. */
function updateWorker(): void {
  void navigator.serviceWorker?.getRegistration().then((reg) => reg?.update()).catch(() => undefined);
}

async function check(): Promise<void> {
  if (wall || Date.now() - lastCheck < RECHECK_MS) return;
  lastCheck = Date.now();
  const required = await requiredVersion();
  if (required && isOutdated(__VERSION__, required)) showWall(required.trim());
}

/** Check on launch and each time the app comes back to the front. */
export function startVersionGate(): void {
  void dropOldArtCaches();
  // A new version's service worker takes over by itself but leaves this page on the old code:
  // reload into the new one at once instead of waiting for the next launch.
  // (Not on the very first install, when there was no old worker.)
  const sw = navigator.serviceWorker;
  if (sw) {
    const hadWorker = !!sw.controller;
    let reloading = false;
    sw.addEventListener('controllerchange', async () => {
      if (!hadWorker || reloading) return;
      reloading = true;
      // redrawn pictures keep their file names, so the runtime art cache (StaleWhileRevalidate)
      // would serve the old art on this launch and only refresh it in the background: drop that
      // cache first, so the reload below fetches the new pictures (they repopulate it as they load)
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.filter((k) => k.includes('art')).map((k) => caches.delete(k)));
        }
      } catch {
        // reload anyway: the new worker is in charge either way
      }
      location.reload();
    });
  }
  void check();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    updateWorker();
    void check();
  });
}
