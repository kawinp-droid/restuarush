const DISMISS_KEY = 'restuarush.iosHintDismissed';

function isIos(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isStandalone(): boolean {
  return (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches;
}

/** On iPhone Safari (not installed), explain how to add the game to the home screen. */
export function showIosInstallHint(force = false): void {
  if (!force && (!isIos() || isStandalone() || sessionStorage.getItem(DISMISS_KEY))) return;
  const box = document.createElement('div');
  box.setAttribute('role', 'dialog');
  box.style.cssText = [
    'position:fixed', 'left:50%', 'transform:translateX(-50%)', 'width:min(520px, calc(100% - 24px))', 'box-sizing:border-box',
    'bottom:calc(12px + env(safe-area-inset-bottom))', 'z-index:10',
    'background:#2b2350', 'color:#fff', 'border:3px solid #ff7eb6', 'border-radius:22px', 'padding:14px 18px',
    'font-family:Kanit,sans-serif', 'font-size:17px', 'line-height:1.45', 'box-shadow:0 6px 0 #2a1430', 'text-align:center',
  ].join(';');
  box.innerHTML = `
    <div style="font-weight:700;font-size:19px;margin-bottom:6px">ติดตั้งเกมลงหน้าจอ</div>
    <div>แตะปุ่มแชร์ <span aria-hidden="true" style="display:inline-block;border:2px solid #fff;border-radius:6px;padding:0 6px">⬆</span>
    แล้วเลือก "เพิ่มไปยังหน้าจอหลัก"</div>
    <div style="color:#c9bdf0;font-size:15px;margin-top:4px">ถ้าเล่นใน Safari เฉยๆ เซฟอาจหายได้</div>`;
  const btn = document.createElement('button');
  btn.textContent = 'เข้าใจแล้ว';
  btn.style.cssText = 'margin-top:12px;font:700 18px Kanit,sans-serif;color:#fff;background:#ff4f8b;border:3px solid #2a1430;border-radius:16px;padding:8px 28px';
  btn.addEventListener('click', () => {
    sessionStorage.setItem(DISMISS_KEY, '1');
    box.remove();
  });
  box.appendChild(btn);
  document.body.appendChild(box);
}
