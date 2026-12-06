import Phaser from 'phaser';
import { COLORS, shade } from './ui';

export type Box = [x: number, y: number, w: number, h: number];

interface Zone {
  /** Counter block under the whole station. */
  block: Box;
  color: number;
  /** Inset trays the food and ingredients sit on. */
  trays: Box[];
}

/** Five stations, each its own counter block in its own colour, with trays for what sits on it. */
export const ZONES: Zone[] = [
  { block: [6, 336, 200, 378], color: 0x8fcfee, trays: [[16, 346, 180, 150], [16, 506, 180, 198]] }, // drinks + ice cream
  { block: [212, 336, 124, 378], color: 0xf0bf55, trays: [[220, 346, 108, 92], [220, 606, 108, 100]] }, // fryer + trash
  { block: [342, 336, 300, 378], color: 0xd99a62, trays: [[350, 346, 284, 246], [350, 602, 284, 104]] }, // pizza
  { block: [648, 336, 406, 378], color: 0x92d6a4, trays: [[656, 346, 390, 246], [656, 602, 390, 104]] }, // burgers
  { block: [1060, 336, 214, 378], color: 0x9a94b8, trays: [[1068, 334, 198, 272], [1068, 606, 198, 100]] }, // grill
];

const R = 18;

function block(g: Phaser.GameObjects.Graphics, [x, y, w, h]: Box, c: number): void {
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(x - 3, y - 3, w + 6, h + 6, R + 3);
  g.fillStyle(shade(c, 0.62), 1).fillRoundedRect(x, y, w, h, R);
  g.fillStyle(c, 1).fillRoundedRect(x, y, w, h - 14, R);
  g.fillStyle(0xffffff, 0.35).fillRoundedRect(x + 12, y + 6, w - 24, 6, 3);
}

function tray(g: Phaser.GameObjects.Graphics, [x, y, w, h]: Box, c: number): void {
  const r = 14;
  g.fillStyle(COLORS.ink, 0.9).fillRoundedRect(x - 2, y - 2, w + 4, h + 4, r + 2);
  g.fillStyle(shade(c, 1.45), 1).fillRoundedRect(x, y, w, h, r);
  g.fillStyle(shade(c, 0.78), 1).fillRoundedRect(x + 6, y + 6, w - 12, h - 12, r - 4);
  g.fillStyle(shade(c, 0.9), 1).fillRoundedRect(x + 6, y + 10, w - 12, h - 16, r - 4);
}

/** Centre and size of tray `i` of zone `z`, for covering it (e.g. while locked). */
export function trayRect(z: number, i: number): { x: number; y: number; w: number; h: number } {
  const [x, y, w, h] = ZONES[z].trays[i];
  return { x: x + w / 2, y: y + h / 2, w, h };
}

export function drawStationZones(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(2);
  for (const z of ZONES) {
    block(g, z.block, z.color);
    for (const t of z.trays) tray(g, t, z.color);
  }
}
