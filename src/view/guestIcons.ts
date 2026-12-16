import Phaser from 'phaser';
import type { GuestId } from '../core/branch/isekai/guests';
import { t, type TextKey } from '../i18n';
import { COLORS, panel, text, TXT } from './ui';

/** Each customer's badge colour. */
const BADGE: Record<GuestId, number> = {
  fighter: 0xff7a3c, knight: 0x7f93b8, magical: 0xff8ac4, swordsman: 0x4fb98a, truck: 0x4aa3e0, goddess: 0xf2b631, wizard: 0x6f6ae0, demon: 0x8a3fa8,
};

/** A quirk's little badge, drawn with code: `size` is its width. */
export function drawGuestIcon(scene: Phaser.Scene, x: number, y: number, id: GuestId, size: number): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  // drawn on a 40-wide badge and scaled
  g.fillStyle(COLORS.ink, 1).fillCircle(0, 0, 20);
  g.fillStyle(BADGE[id], 1).fillCircle(0, 0, 17.5);
  const W = 0xffffff;
  const poly = (color: number, pts: readonly (readonly [number, number])[]): void => {
    g.fillStyle(color, 1).fillPoints(pts.map(([px, py]) => new Phaser.Math.Vector2(px, py)), true);
  };
  switch (id) {
    case 'fighter': // a flame
      poly(W, [[0, -13], [5, -6], [8, -8], [10, 2], [7, 9], [0, 12], [-7, 9], [-10, 2], [-7, -5], [-3, -3]]);
      poly(0xffd23f, [[0, -3], [4, 3], [3, 8], [0, 10], [-3, 8], [-4, 3]]);
      break;
    case 'knight': // an hourglass
      poly(W, [[-8, -9], [8, -9], [0, 0]]);
      poly(W, [[0, 0], [8, 9], [-8, 9]]);
      g.fillStyle(W, 1).fillRect(-10, -12, 20, 3).fillRect(-10, 9, 20, 3);
      poly(0xffd23f, [[0, 3], [5, 9], [-5, 9]]);
      break;
    case 'magical': // a heart
      g.fillStyle(W, 1).fillCircle(-4.8, -3.5, 5.6).fillCircle(4.8, -3.5, 5.6);
      poly(W, [[-9.8, -0.8], [9.8, -0.8], [0, 11]]);
      break;
    case 'swordsman': // two plates
      for (const [px, py] of [[-4, -4], [4, 4]]) {
        g.fillStyle(COLORS.ink, 1).fillCircle(px, py, 9.5);
        g.fillStyle(W, 1).fillCircle(px, py, 8);
        g.lineStyle(1.5, BADGE[id], 1).strokeCircle(px, py, 4.5);
      }
      break;
    case 'truck': // an arrow coming back round
      g.lineStyle(4, W, 1).beginPath().arc(0, 0, 8.5, -Math.PI * 0.25, Math.PI * 1.25).strokePath();
      poly(W, [[-12, -5], [-1, -12], [-1, -1]]);
      break;
    case 'goddess': // a halo over a head
      g.fillStyle(W, 1).fillCircle(0, 5, 6.5);
      g.lineStyle(3, W, 1).strokeEllipse(0, -7, 19, 7);
      break;
    case 'wizard': // a wand with a star
      g.lineStyle(4, W, 1).lineBetween(-9, 10, 2, -1);
      g.fillStyle(0xffd23f, 1).fillPoints(new Phaser.Geom.Polygon(star(5, -5, 8.5, 3.8)).points, true);
      break;
    case 'demon': // horns
      poly(W, [[-12, -11], [-9, -3], [-3, 0], [-6, 5], [-12, 1], [-14, -5]]);
      poly(W, [[12, -11], [9, -3], [3, 0], [6, 5], [12, 1], [14, -5]]);
      g.fillStyle(W, 1).fillCircle(0, 5, 6.5);
      break;
  }
  return scene.add.container(x, y, [g]).setScale(size / 40);
}

function star(cx: number, cy: number, r: number, inner: number): { x: number; y: number }[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? inner : r;
    return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d };
  });
}

/** The pause screen's list of customers met so far: badge, name and quirk, one row each. */
export function guestList(scene: Phaser.Scene, cx: number, cy: number, w: number, maxH: number, title: string, ids: readonly GuestId[]): Phaser.GameObjects.GameObject[] {
  const rowH = Math.min(84, (maxH - 70) / Math.max(1, ids.length));
  const h = Math.min(maxH, 70 + rowH * Math.max(1, ids.length));
  const top = cy - h / 2;
  const out: Phaser.GameObjects.GameObject[] = [panel(scene, cx, cy, w, h, 0x2a1d3e), text(scene, cx, top + 30, title, 26, TXT.gold, true)];
  const left = cx - w / 2;
  ids.forEach((id, i) => {
    const y = top + 56 + rowH * (i + 0.5);
    out.push(drawGuestIcon(scene, left + 54, y, id, 54));
    out.push(text(scene, left + 94, y - 16, t(`branch.guest.${id}` as TextKey), 23, '#ffffff', true).setOrigin(0, 0.5));
    const quirk = text(scene, left + 94, y + 15, t(`branch.quirk.${id}` as TextKey), 20, TXT.soft).setOrigin(0, 0.5);
    // one line each, so the rows stay even
    const room = w - 94 - 22;
    if (quirk.width > room) quirk.setScale(room / quirk.width);
    out.push(quirk);
  });
  return out;
}
