import Phaser from 'phaser';
import { FULL } from './screen';
import { sfx } from '../audio';
import { H, W } from './layout';

export const FONT = 'Kanit';
/** Outline colour shared with the SVG art (anime cel style). */
export const INK = '#2a1430';
export const COLORS = {
  ink: 0x2a1430, tomato: 0xff4f8b, mustard: 0xffc93c, lettuce: 0x4cc96a, sky: 0x7fd6ff,
  grey: 0x6a6488, indigo: 0x5a6be0, night: 0x2b2350, nightDeep: 0x1a1430, panel: 0x3a2f6e, lavender: 0xd8ccff,
  wood: 0xb9845a,
};
/** Text colours used across scenes. */
export const TXT = { main: '#ffffff', soft: '#c9bdf0', gold: '#ffd23f', pink: '#ff7eb6', good: '#5ee07a', bad: '#ff6b7a' };

/** Multiply each RGB channel by `f` (f<1 darkens, f>1 lightens toward white). */
export function shade(color: number, f: number): number {
  const ch = (c: number) => Math.round(f <= 1 ? c * f : c + (255 - c) * (f - 1));
  const r = ch((color >> 16) & 255), g = ch((color >> 8) & 255), b = ch(color & 255);
  return (Math.min(255, r) << 16) | (Math.min(255, g) << 8) | Math.min(255, b);
}

export function text(scene: Phaser.Scene, x: number, y: number, str: string, size = 36, color = TXT.main, bold = false): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, str, {
    fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal',
    padding: { top: Math.round(size * 0.25), bottom: Math.round(size * 0.1), left: 4, right: 4 },
  }).setOrigin(0.5);
  if (bold) t.setStroke(INK, Math.max(4, Math.round(size * 0.16)));
  return t;
}

/** Thai has no spaces between words: break a line at any word, so a long run stays inside a narrow card. */
export function wrapWords(width: number): (s: string, label: Phaser.GameObjects.Text) => string[] {
  return (s, label) => {
    const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: 'word' }) => { segment(t: string): Iterable<{ segment: string }> } }).Segmenter;
    const words = Seg ? Array.from(new Seg('th', { granularity: 'word' }).segment(s), (x) => x.segment) : s.split(/(?= )/);
    const lines = [''];
    for (const w of words) {
      const longer = lines[lines.length - 1] + w;
      // a closing mark never starts a line
      if (/[\p{L}\p{N}]/u.test(w) && label.context.measureText(longer.trim()).width > width) lines.push(w);
      else lines[lines.length - 1] = longer;
    }
    return lines.map((l) => l.trim()).filter((l) => l.length > 0);
  };
}

export interface ButtonOpts { w?: number; h?: number; fill?: number; size?: number; disabled?: boolean }

/** White is the old "secondary" colour; in the night palette that becomes indigo. */
const tone = (f: number): number => (f === 0xffffff ? COLORS.indigo : f);

function drawButton(g: Phaser.GameObjects.Graphics, w: number, h: number, fill: number): void {
  const r = Math.min(22, h / 3);
  g.clear();
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 14, r + 3);
  g.fillStyle(shade(fill, 0.6), 1).fillRoundedRect(-w / 2, -h / 2 + 8, w, h, r);
  g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, r);
  g.fillStyle(shade(fill, 0.82), 1).fillRoundedRect(-w / 2, h / 2 - h * 0.34, w, h * 0.34, { tl: 0, tr: 0, bl: r, br: r });
  g.fillStyle(0xffffff, 0.35).fillRoundedRect(-w / 2 + 14, -h / 2 + 7, w - 28, Math.max(6, h * 0.16), Math.max(3, h * 0.08));
  g.lineStyle(3, shade(fill, 1.55), 1).strokeRoundedRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, r - 2);
}

/** Cel-shaded button with a press-scale tween. Returns the container. */
export function button(scene: Phaser.Scene, x: number, y: number, label: string, onTap: () => void, opts: ButtonOpts = {}): Phaser.GameObjects.Container {
  const { w = 320, h = 96, size = 40, disabled = false } = opts;
  const fill = tone(opts.fill ?? COLORS.tomato);
  const g = scene.add.graphics();
  const draw = (f: number) => drawButton(g, w, h, tone(f));
  draw(disabled ? COLORS.grey : fill);
  const t = text(scene, 0, -2, label, size, TXT.main, true);
  const c = scene.add.container(x, y, [g, t]).setSize(w, h + 10);
  c.setData('label', t);
  c.setData('redraw', draw);
  c.setData('disabled', disabled);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => {
    if (c.getData('disabled')) return;
    pressPop(scene, c, 0.94);
  });
  c.on('pointerup', () => {
    if (c.getData('disabled')) return;
    sfx('tap');
    onTap();
  });
  return c;
}

/** Press feedback that always returns to the object's resting scale (safe to spam). */
export function pressPop(scene: Phaser.Scene, obj: Phaser.GameObjects.Container, to: number): void {
  const base = (obj.getData('baseScale') as number | undefined) ?? obj.scale;
  obj.setData('baseScale', base);
  scene.tweens.killTweensOf(obj);
  obj.setScale(base);
  scene.tweens.add({ targets: obj, scale: base * to, duration: 60, yoyo: true, onComplete: () => obj.setScale(base) });
}

export function setButtonEnabled(c: Phaser.GameObjects.Container, enabled: boolean, fill = COLORS.tomato): void {
  c.setData('disabled', !enabled);
  (c.getData('redraw') as (f: number) => void)(enabled ? fill : COLORS.grey);
}

/** Night-purple panel with a light rim. */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill: number = COLORS.panel): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics({ x, y });
  g.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 4, -h / 2 + 12, w, h, 28);
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 30);
  g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 26);
  g.fillStyle(0xffffff, 0.07).fillRoundedRect(-w / 2, -h / 2, w, 70, { tl: 26, tr: 26, bl: 0, br: 0 });
  g.lineStyle(3, COLORS.lavender, 0.8).strokeRoundedRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 20);
  return g;
}

/** Square tappable kitchen tile with an icon. */
/** The tray picture that stands for each ingredient source. */
/** Width over height of the standard tray pictures (236 x 360). */
const TRAY_ASPECT = 236 / 360;
const INGREDIENT_TRAY: Record<string, string> = {
  bun_top: 'tray_bun', lettuce_layer: 'tray_lettuce', tomato_layer: 'tray_tomato', onion_layer: 'tray_onion',
  patty_box: 'tray_patty', dough: 'tray_dough', sauce: 'tray_sauce', cheese: 'tray_cheese', pepperoni: 'tray_pepperoni', mushroom: 'tray_mushroom',
  potato: 'tray_potato', chicken_raw: 'tray_chicken', trash: 'trash_can',
};

export function tile(scene: Phaser.Scene, x: number, y: number, key: string, onTap: () => void, size = 96, iconScale = 0.72, fill = 0xf4f1ff): Phaser.GameObjects.Container {
  // its own tray of that ingredient (docs/art-request-03): one picture, taller than wide
  const trayKey = INGREDIENT_TRAY[key];
  if (trayKey && scene.textures.exists(trayKey)) {
    const img = scene.add.image(0, 0, trayKey);
    const h = size * 1.36;
    img.setScale(Math.min(h / img.height, size / img.width));
    // the sauce and cheese trays were drawn narrower than the rest: widen them to the same shape
    if (trayKey === 'tray_sauce' || trayKey === 'tray_cheese') img.scaleX = img.scaleY * Math.max(1, (TRAY_ASPECT * img.height) / img.width);
    const c = scene.add.container(x, y, [img]).setSize(img.displayWidth, img.displayHeight);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => pressPop(scene, c, 0.92));
    c.on('pointerup', onTap);
    return c;
  }
  // an ingredient bin picture when there is one (docs/art-request-02), else a drawn card
  if (scene.textures.exists('ingredient_bin')) {
    const bin = scene.add.image(0, 0, 'ingredient_bin');
    bin.setScale((size + 8) / Math.max(bin.width, bin.height));
    const img = scene.add.image(0, -size * 0.1, key);
    img.setScale((size * iconScale * 1.05) / Math.max(img.width, img.height));
    const c = scene.add.container(x, y, [bin, img]).setSize(size, size + 6);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => pressPop(scene, c, 0.9));
    c.on('pointerup', onTap);
    return c;
  }
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(-size / 2 - 3, -size / 2 - 3, size + 6, size + 12, 20);
  g.fillStyle(shade(fill, 0.72), 1).fillRoundedRect(-size / 2, -size / 2 + 6, size, size, 18);
  g.fillStyle(fill, 1).fillRoundedRect(-size / 2, -size / 2, size, size, 18);
  g.fillStyle(0xffffff, 0.6).fillRoundedRect(-size / 2 + 10, -size / 2 + 6, size - 20, 8, 4);
  const img = scene.add.image(0, 2, key);
  const s = (size * iconScale) / Math.max(img.width, img.height);
  img.setScale(s);
  const c = scene.add.container(x, y, [g, img]).setSize(size, size + 6);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => pressPop(scene, c, 0.9));
  c.on('pointerup', onTap);
  return c;
}

/** Progress bar drawn into `g` centered at (x,y). */
export function bar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, frac: number, color: number): void {
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, (h + 6) / 2);
  g.fillStyle(COLORS.nightDeep, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, h / 2);
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 2) {
    const r = Math.min(h / 2, fw / 2);
    g.fillStyle(color, 1).fillRoundedRect(x - w / 2, y - h / 2, fw, h, r);
    g.fillStyle(0xffffff, 0.4).fillRect(x - w / 2 + r, y - h / 2 + 2, Math.max(0, fw - 2 * r), Math.max(1, h * 0.25));
  }
}

/** Night-sky gradient backdrop with slowly turning light rays, used by every menu screen. */
export function nightBg(scene: Phaser.Scene, raysY = 520): void {
  const g = scene.add.graphics();
  g.fillGradientStyle(0x3d2c74, 0x3d2c74, COLORS.nightDeep, COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
  const rays = scene.add.image(W / 2, raysY, 'rays').setDisplaySize(2400, 2400).setAlpha(0.9);
  scene.tweens.add({ targets: rays, angle: 360, duration: 60000, repeat: -1 });
  // a few twinkling stars
  for (let i = 0; i < 18; i++) {
    const s = scene.add.image(Phaser.Math.Between(-300, W + 300), Phaser.Math.Between(20, H - 20), 'spark')
      .setDisplaySize(14, 14).setAlpha(0.2);
    scene.tweens.add({ targets: s, alpha: 0.9, duration: Phaser.Math.Between(700, 1600), yoyo: true, repeat: -1, delay: i * 140 });
  }
}

/** One-shot sparkle burst at (x,y). */
export function burst(scene: Phaser.Scene, x: number, y: number, n = 12, tints = [0xffd23f, 0xff7eb6, 0x7fd6ff, 0xffffff]): void {
  const em = scene.add.particles(0, 0, 'spark', {
    speed: { min: 140, max: 360 }, angle: { min: 0, max: 360 }, scale: { start: 0.16, end: 0 },
    lifespan: { min: 380, max: 700 }, rotate: { min: 0, max: 180 }, tint: tints, emitting: false,
  }).setDepth(80);
  em.explode(n, x, y);
  scene.time.delayedCall(900, () => em.destroy());
}
