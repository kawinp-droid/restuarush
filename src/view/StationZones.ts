import Phaser from 'phaser';
import { kw, kx } from './layout';
import { COLORS, shade } from './ui';

export type Box = [x: number, y: number, w: number, h: number];

interface Zone {
  /** Counter block under the whole station. */
  block: Box;
  color: number;
  /** Counter picture (docs/art-request-02). */
  art: string;
  /** Inset trays the food sits on. */
  trays: Box[];
  /** The row of ingredient trays (each its own picture), covered while the station is locked. */
  bins?: Box;
}

/** Five stations, each its own counter block in its own colour, with trays for what sits on it. */
export const ZONES: Zone[] = [
  { block: [20, 336, 186, 378], color: 0x8fcfee, art: 'counter_blue', trays: [[28, 346, 170, 168], [28, 522, 170, 182]] }, // drinks + ice cream
  { block: [212, 336, 186, 378], color: 0xf0bf55, art: 'counter_yellow', trays: [[220, 346, 170, 92]], bins: [220, 590, 170, 116] }, // fryers
  { block: [404, 336, 320, 378], color: 0xd99a62, art: 'counter_wood', trays: [[410, 350, 150, 232]], bins: [412, 590, 304, 116] }, // pizza: a tray under the boards; the oven stands on the counter
  { block: [730, 336, 334, 378], color: 0x92d6a4, art: 'counter_green', trays: [[738, 344, 318, 240]], bins: [738, 590, 318, 116] }, // burgers
  { block: [1070, 336, 186, 378], color: 0x9a94b8, art: 'counter_steel', trays: [[1076, 368, 174, 208]], bins: [1076, 590, 174, 116] }, // grill, the patty tray and the trash
];

const R = 18;

/** A design box spread to this screen's width. */
const onScreen = ([x, y, w, h]: Box): Box => [kx(x), y, kw(w), h];

export function block(g: Phaser.GameObjects.Graphics, [x, y, w, h]: Box, c: number): void {
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(x - 3, y - 3, w + 6, h + 6, R + 3);
  g.fillStyle(shade(c, 0.62), 1).fillRoundedRect(x, y, w, h, R);
  g.fillStyle(c, 1).fillRoundedRect(x, y, w, h - 14, R);
  g.fillStyle(0xffffff, 0.35).fillRoundedRect(x + 12, y + 6, w - 24, 6, 3);
}

export function tray(g: Phaser.GameObjects.Graphics, [x, y, w, h]: Box, c: number): void {
  const r = 14;
  g.fillStyle(COLORS.ink, 0.9).fillRoundedRect(x - 2, y - 2, w + 4, h + 4, r + 2);
  g.fillStyle(shade(c, 1.45), 1).fillRoundedRect(x, y, w, h, r);
  g.fillStyle(shade(c, 0.78), 1).fillRoundedRect(x + 6, y + 6, w - 12, h - 12, r - 4);
  g.fillStyle(shade(c, 0.9), 1).fillRoundedRect(x + 6, y + 10, w - 12, h - 16, r - 4);
}

/** Centre and size of tray `i` of zone `z`, for covering it (e.g. while locked). */
export function trayRect(z: number, i: number): { x: number; y: number; w: number; h: number } {
  const z0 = ZONES[z];
  const [x, y, w, h] = onScreen(i < z0.trays.length ? z0.trays[i] : z0.bins!);
  return { x: x + w / 2, y: y + h / 2, w, h };
}

/** Stretch a picture over a box without distorting its rim: corners keep their size, scaled by `s`. */
export function stretchPanel(scene: Phaser.Scene, key: string, [x, y, w, h]: Box, s: number, edge: [l: number, r: number, t: number, b: number], depth: number): Phaser.GameObjects.NineSlice {
  return scene.add.nineslice(x + w / 2, y + h / 2, key, undefined, w / s, h / s, ...edge).setScale(s).setDepth(depth);
}

export function drawStationZones(scene: Phaser.Scene): void {
  const art = (k: string) => scene.textures.exists(k);
  const g = scene.add.graphics().setDepth(2);
  for (const z of ZONES) {
    const blk = onScreen(z.block);
    if (art(z.art)) stretchPanel(scene, z.art, blk, 0.55, [56, 56, 48, 78], 2);
    else block(g, blk, z.color);
    for (const t of z.trays.map(onScreen)) {
      if (art('tray')) stretchPanel(scene, 'tray', t, 0.5, [52, 52, 50, 56], 3).setTint(shade(z.color, 1.45)); // the tray takes its station's colour
      else tray(g, t, z.color);
    }
  }
}
