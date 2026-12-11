import { normalizeCode } from '../net/duoLink';
import { t } from '../i18n';

/**
 * DOM dialog over the canvas for a duo room code (a real <input> so the phone keyboard works).
 * Resolves the cleaned code, or null when cancelled.
 */
export function askRoomCode(): Promise<string | null> {
  return new Promise((resolve) => {
    const shade = document.createElement('div');
    shade.style.cssText = 'position:fixed;inset:0;z-index:30;background:rgba(18,14,36,0.78);display:flex;align-items:flex-start;justify-content:center;padding-top:max(10px, env(safe-area-inset-top));box-sizing:border-box;font-family:Kanit,sans-serif';
    const box = document.createElement('form');
    box.setAttribute('role', 'dialog');
    box.style.cssText = 'width:min(380px, calc(100% - 32px));box-sizing:border-box;background:#2b2350;color:#fff;border:3px solid #ff7eb6;border-radius:22px;padding:10px 18px 12px;text-align:center;box-shadow:0 6px 0 #2a1430';
    const title = document.createElement('div');
    title.style.cssText = 'font-weight:700;font-size:20px';
    title.textContent = t('duo.codeAsk');
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 8;
    input.autocomplete = 'off';
    input.autocapitalize = 'characters';
    input.enterKeyHint = 'go';
    input.style.cssText = 'width:100%;box-sizing:border-box;font:700 30px Kanit,sans-serif;letter-spacing:10px;text-align:center;text-transform:uppercase;padding:4px 14px;margin-top:6px;border-radius:14px;border:3px solid #2a1430;background:#f4f1ff;color:#2a1430;outline:none;user-select:text;-webkit-user-select:text';
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:12px;justify-content:center;margin-top:10px';
    const btn = (label: string, bg: string, type: 'submit' | 'button') => {
      const b = document.createElement('button');
      b.type = type;
      b.textContent = label;
      b.style.cssText = `font:700 18px Kanit,sans-serif;color:#fff;background:${bg};border:3px solid #2a1430;border-radius:16px;padding:4px 26px;touch-action:manipulation`;
      return b;
    };
    const ok = btn(t('duo.codeOk'), '#ff4f8b', 'submit');
    const cancel = btn(t('duo.codeCancel'), '#5a6be0', 'button');
    row.append(cancel, ok);
    box.append(title, input, row);
    shade.appendChild(box);
    document.body.appendChild(shade);
    const done = (code: string | null) => {
      input.blur();
      shade.remove();
      resolve(code);
    };
    box.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = normalizeCode(input.value);
      if (code) done(code);
      else input.style.borderColor = '#ff6b7a';
    });
    cancel.addEventListener('click', () => done(null));
    setTimeout(() => input.focus(), 50);
  });
}
