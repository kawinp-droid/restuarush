import { t } from '../i18n';

const DISMISS_KEY = 'restuarush.iosHintDismissed';

type Platform = 'ios' | 'android' | 'other';

export function platform(): Platform {
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  return /Android/i.test(navigator.userAgent) ? 'android' : 'other';
}

/** Running from the home-screen icon rather than in a browser tab. */
export function isInstalled(): boolean {
  return (navigator as Navigator & { standalone?: boolean }).standalone === true
    || ['standalone', 'fullscreen'].some((m) => matchMedia(`(display-mode: ${m})`).matches);
}

/** Chrome on Android offers its own install prompt; keep it for the "install now" button. */
interface InstallPrompt extends Event { prompt: () => Promise<void> }
let deferred: InstallPrompt | null = null;
export function catchInstallPrompt(): void {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPrompt;
  });
  addEventListener('appinstalled', () => { deferred = null; });
}

let open: HTMLElement | null = null;

function section(title: string, steps: string[], here: boolean): string {
  const items = steps.map((s) => `<li style="margin:3px 0">${s}</li>`).join('');
  return `<div style="flex:1;min-width:0;background:${here ? '#3b2f6e' : '#241d45'};border:2px solid ${here ? '#ff7eb6' : '#4a3f7a'};
    border-radius:16px;padding:8px 12px;text-align:left">
    <div style="font-weight:700;font-size:17px;color:${here ? '#ffd166' : '#fff'}">${title}${here ? ` <span style="font-size:13px;color:#ff7eb6">· ${t('install.thisPhone')}</span>` : ''}</div>
    <ol style="margin:4px 0 0;padding-left:20px;font-size:15px;line-height:1.35">${items}</ol></div>`;
}

const key = (s: string) => `<span aria-hidden="true" style="display:inline-block;border:2px solid #fff;border-radius:6px;padding:0 5px;line-height:1.2">${s}</span>`;

/** How to put the game on the home screen, for iPhone and Android. Closed with the button; once per session when shown by itself. */
export function showInstallGuide(): void {
  if (open) return;
  const here = platform();
  const box = document.createElement('div');
  box.setAttribute('role', 'dialog');
  box.style.cssText = [
    'position:fixed', 'left:50%', 'top:50%', 'transform:translate(-50%,-50%)', 'width:min(760px, calc(100% - 24px))',
    'max-height:calc(100% - 20px)', 'overflow:auto', 'box-sizing:border-box', 'z-index:10',
    'background:#2b2350', 'color:#fff', 'border:3px solid #ff7eb6', 'border-radius:22px', 'padding:12px 16px',
    'font-family:Kanit,sans-serif', 'box-shadow:0 6px 0 #2a1430', 'text-align:center',
  ].join(';');
  const ios = section(t('install.ios'), [
    t('install.ios1'), `${t('install.ios2')} ${key('⬆')}`, t('install.ios3'), t('install.ios4'),
  ], here === 'ios');
  const android = section(t('install.android'), [
    t('install.and1'), `${t('install.and2')} ${key('⋮')}`, t('install.and3'), t('install.and4'),
  ], here === 'android');
  box.innerHTML = `
    <div style="font-weight:700;font-size:20px">${t('install.title')}</div>
    <div style="font-size:14px;color:#c9bdf0;margin:2px 0 8px">${t('install.why')}</div>
    <div style="display:flex;gap:10px">${here === 'android' ? android + ios : ios + android}</div>`;
  const row = document.createElement('div');
  row.style.cssText = 'margin-top:10px;display:flex;gap:10px;justify-content:center';
  const btnCss = 'font:700 18px Kanit,sans-serif;color:#fff;border:3px solid #2a1430;border-radius:16px;padding:6px 26px';
  const close = () => {
    sessionStorage.setItem(DISMISS_KEY, '1');
    box.remove();
    open = null;
  };
  if (deferred) {
    const now = document.createElement('button');
    now.textContent = t('install.now');
    now.style.cssText = `${btnCss};background:#3fbf6a`;
    now.addEventListener('click', () => {
      void deferred?.prompt();
      deferred = null;
      close();
    });
    row.appendChild(now);
  }
  const ok = document.createElement('button');
  ok.textContent = t('install.ok');
  ok.style.cssText = `${btnCss};background:#ff4f8b`;
  ok.addEventListener('click', close);
  row.appendChild(ok);
  box.appendChild(row);
  document.body.appendChild(box);
  open = box;
}

/** On a phone browser (not installed), show the guide by itself once per session. */
export function autoInstallGuide(force = false): void {
  if (!force && (platform() === 'other' || isInstalled() || sessionStorage.getItem(DISMISS_KEY))) return;
  showInstallGuide();
}
