import { cleanShopName, randomShopName, SHOP_NAME_MAX } from '../core/save';
import { t } from '../i18n';

let open: Promise<string> | null = null;

/**
 * DOM dialog over the canvas for naming the shop (a real <input> so the iOS keyboard works).
 * Resolves the cleaned name, or the current name / a random one when skipped.
 */
export function askShopName(current: string | null): Promise<string> {
  if (open) return open;
  open = new Promise<string>((resolve) => {
    const shade = document.createElement('div');
    shade.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:30', 'background:rgba(18,14,36,0.78)', 'display:flex',
      // top of the screen: in landscape the iPhone keyboard covers the lower half
      'align-items:flex-start', 'justify-content:center', 'padding-top:max(10px, env(safe-area-inset-top))', 'box-sizing:border-box',
      'font-family:Kanit,sans-serif',
    ].join(';');
    const box = document.createElement('form');
    box.setAttribute('role', 'dialog');
    box.style.cssText = [
      'width:min(460px, calc(100% - 32px))', 'box-sizing:border-box', 'background:#2b2350', 'color:#fff',
      'border:3px solid #ff7eb6', 'border-radius:22px', 'padding:10px 18px 12px', 'text-align:center',
      'box-shadow:0 6px 0 #2a1430',
    ].join(';');
    box.innerHTML = `
      <div style="font-weight:700;font-size:20px">${t('name.title')} <span style="font-weight:400;color:#c9bdf0;font-size:14px">${t('name.hint')}</span></div>`;
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = SHOP_NAME_MAX * 3; // Thai vowel/tone marks are extra code units; cleanShopName caps visible characters
    input.value = current ?? '';
    input.placeholder = t('name.placeholder');
    input.autocomplete = 'off';
    input.enterKeyHint = 'done';
    input.style.cssText = [
      'width:100%', 'box-sizing:border-box', 'font:400 18px Kanit,sans-serif', 'padding:6px 14px', 'margin-top:6px', 'border-radius:14px',
      'border:3px solid #2a1430', 'background:#f4f1ff', 'color:#2a1430', 'outline:none',
      'user-select:text', '-webkit-user-select:text', 'touch-action:manipulation',
    ].join(';');
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:12px;justify-content:center;margin-top:10px';
    const btn = (label: string, bg: string, type: 'submit' | 'button') => {
      const b = document.createElement('button');
      b.type = type;
      b.textContent = label;
      b.style.cssText = `font:700 18px Kanit,sans-serif;color:#fff;background:${bg};border:3px solid #2a1430;border-radius:16px;padding:4px 26px;touch-action:manipulation`;
      return b;
    };
    const ok = btn(t('name.ok'), '#ff4f8b', 'submit');
    const skip = btn(t(current ? 'name.cancel' : 'name.skip'), '#5a6be0', 'button');
    row.append(skip, ok);
    box.append(input, row);
    shade.appendChild(box);
    document.body.appendChild(shade);

    const done = (name: string) => {
      input.blur();
      shade.remove();
      open = null;
      window.scrollTo(0, 0); // iOS leaves the page scrolled after the keyboard closes
      resolve(name);
    };
    box.addEventListener('submit', (e) => {
      e.preventDefault();
      done(cleanShopName(input.value) ?? current ?? randomShopName(Math.random, t('name.random')));
    });
    skip.addEventListener('click', () => done(current ?? randomShopName(Math.random, t('name.random'))));
    // stop taps from reaching the game canvas underneath
    for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup']) {
      shade.addEventListener(ev, (e) => e.stopPropagation());
    }
    setTimeout(() => input.focus(), 50);
  });
  return open;
}
