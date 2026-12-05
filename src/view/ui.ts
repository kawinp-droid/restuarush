import Phaser from 'phaser';
import { sfx } from '../audio';

export const FONT = 'Kanit';
export const INK = '#3b2414';
export const COLORS = {
  cream: 0xffe9c7, ink: 0x3b2414, tomato: 0xe94f37, mustard: 0xf6b93b, lettuce: 0x6ab04c,
  wood: 0xc68b59, woodDark: 0x8a5a36, tile: 0xfff6e6, sky: 0x7ec4cf, grey: 0xb8a99a,
};

export function text(scene: Phaser.Scene, x: number, y: number, str: string, size = 36, color = INK, bold = false): Phaser.GameObjects.Text {
  return scene.add.text(x, y, str, {
    fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal',
    padding: { top: Math.round(size * 0.25), bottom: Math.round(size * 0.1) },
  }).setOrigin(0.5);
}

export interface ButtonOpts { w?: number; h?: number; fill?: number; size?: number; color?: string; disabled?: boolean }

/** Rounded button with a press-scale tween. Returns the container; set `.setData('disabled', true)` to grey it. */
export function button(scene: Phaser.Scene, x: number, y: number, label: string, onTap: () => void, opts: ButtonOpts = {}): Phaser.GameObjects.Container {
  const { w = 320, h = 96, fill = COLORS.tomato, size = 40, color = '#ffffff', disabled = false } = opts;
  const g = scene.add.graphics();
  const draw = (f: number) => {
    g.clear();
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 24);
    g.fillStyle(f, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 24);
    g.lineStyle(5, COLORS.ink, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 24);
  };
  draw(disabled ? COLORS.grey : fill);
  const t = text(scene, 0, 0, label, size, color, true);
  const c = scene.add.container(x, y, [g, t]).setSize(w, h + 6);
  c.setData('label', t);
  c.setData('redraw', draw);
  c.setData('disabled', disabled);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => {
    if (c.getData('disabled')) return;
    scene.tweens.add({ targets: c, scale: 0.94, duration: 60, yoyo: true });
  });
  c.on('pointerup', () => {
    if (c.getData('disabled')) return;
    sfx('tap');
    onTap();
  });
  return c;
}

export function setButtonEnabled(c: Phaser.GameObjects.Container, enabled: boolean, fill = COLORS.tomato): void {
  c.setData('disabled', !enabled);
  (c.getData('redraw') as (f: number) => void)(enabled ? fill : COLORS.grey);
}

/** Simple rounded panel. */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill = 0xffffff): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics({ x, y });
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 28);
  g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 28);
  g.lineStyle(5, COLORS.ink, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 28);
  return g;
}

/** Square tappable kitchen tile with an icon. */
export function tile(scene: Phaser.Scene, x: number, y: number, key: string, onTap: () => void, size = 104, iconScale = 0.72, fill = 0xffffff): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(-size / 2, -size / 2 + 5, size, size, 20);
  g.fillStyle(fill, 1).fillRoundedRect(-size / 2, -size / 2, size, size, 20);
  g.lineStyle(4, COLORS.ink, 1).strokeRoundedRect(-size / 2, -size / 2, size, size, 20);
  const img = scene.add.image(0, 0, key);
  const s = (size * iconScale) / Math.max(img.width, img.height);
  img.setScale(s);
  const c = scene.add.container(x, y, [g, img]).setSize(size, size + 5);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => scene.tweens.add({ targets: c, scale: 0.92, duration: 50, yoyo: true }));
  c.on('pointerup', onTap);
  return c;
}

/** Thin progress bar drawn into `g` centered at (x,y). */
export function bar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, frac: number, color: number): void {
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, (h + 6) / 2);
  g.fillStyle(0xffffff, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, h / 2);
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 1) g.fillStyle(color, 1).fillRoundedRect(x - w / 2, y - h / 2, fw, h, Math.min(h / 2, fw / 2));
}
