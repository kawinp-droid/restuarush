/**
 * iOS does not keep `position: fixed; inset: 0` in step with what is really on screen (status bar,
 * Safari toolbars, home-screen app after rotating), which left the game box taller than the screen and
 * its top cut off. Size the box in pixels from the visual viewport, inside the safe area, instead.
 */
let probe: HTMLDivElement | null = null;

/** Safe-area insets in px, read from a hidden element padded with env(). */
export function safeInsets(): { top: number; right: number; bottom: number; left: number } {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;'
      + 'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(probe);
  }
  const s = getComputedStyle(probe);
  return { top: parseFloat(s.paddingTop) || 0, right: parseFloat(s.paddingRight) || 0, bottom: parseFloat(s.paddingBottom) || 0, left: parseFloat(s.paddingLeft) || 0 };
}

export function visibleArea(): { x: number; y: number; w: number; h: number } {
  const vv = window.visualViewport;
  // pinch-zoom is off, so the visual viewport is exactly what the player sees
  const w = Math.min(vv?.width ?? innerWidth, innerWidth);
  const h = Math.min(vv?.height ?? innerHeight, innerHeight);
  return { x: vv?.offsetLeft ?? 0, y: vv?.offsetTop ?? 0, w, h };
}

export function fitGameBox(box: HTMLElement): void {
  if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  const a = visibleArea();
  const i = safeInsets();
  const w = a.w - i.left - i.right;
  const h = a.h - i.top - i.bottom;
  // An installed Android app can report a 0-size window while it is still launching: keep the
  // CSS layout (fill the safe area) until a real size arrives instead of shrinking the game to nothing.
  if (w < 100 || h < 100) {
    Object.assign(box.style, { top: '', left: '', width: '', height: '', right: '', bottom: '' });
    return;
  }
  Object.assign(box.style, { top: `${a.y + i.top}px`, left: `${a.x + i.left}px`, width: `${w}px`, height: `${h}px`, right: 'auto', bottom: 'auto' });
}

/** `?debug` on the URL: show what the phone reports, to diagnose layout problems on a real device. */
export function showViewportDebug(box: HTMLElement): void {
  const el = document.createElement('pre');
  el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:50;margin:0;padding:8px 12px;'
    + 'background:rgba(0,0,0,0.8);color:#7fffa0;font:12px/1.35 monospace;border:2px solid #7fffa0;border-radius:8px;pointer-events:none';
  document.body.appendChild(el);
  const r = (e: Element | null) => {
    if (!e) return '-';
    const b = e.getBoundingClientRect();
    return `${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}x${Math.round(b.height)}`;
  };
  const show = () => {
    const vv = window.visualViewport;
    const i = safeInsets();
    const nav = navigator as Navigator & { standalone?: boolean };
    el.textContent = [
      `app: ${nav.standalone ? 'home screen' : 'browser'}  ${screen.width}x${screen.height} dpr ${devicePixelRatio}`,
      `inner: ${innerWidth}x${innerHeight}  outer: ${outerWidth}x${outerHeight}`,
      `visual: ${vv ? `${Math.round(vv.width)}x${Math.round(vv.height)} @${Math.round(vv.offsetLeft)},${Math.round(vv.offsetTop)} x${vv.scale}` : '-'}`,
      `html: ${document.documentElement.clientWidth}x${document.documentElement.clientHeight}  scroll: ${scrollX},${scrollY}`,
      `safe: t${i.top} r${i.right} b${i.bottom} l${i.left}`,
      `box: ${r(box)}`,
      `canvas: ${r(box.querySelector('canvas'))}`,
    ].join('\n');
  };
  show();
  setInterval(show, 500);
}
