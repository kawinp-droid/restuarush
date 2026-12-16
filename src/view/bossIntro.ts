import Phaser from 'phaser';
import { sfx } from '../audio';
import type { BranchBossRule } from '../core/branch/bosses';
import { introFrame } from './introTimeline';
import { H, W } from './layout';
import { edges, FULL } from './screen';
import { text, TXT } from './ui';

export interface BossIntroOpts {
  /** The boss as the round draws him; the intro only moves him to `boatX`. */
  boat: Phaser.GameObjects.Components.Transform;
  boatX: number;
  boatW: number;
  /** Where the hull meets the water, for the splash. */
  waterY: number;
  /** His picture on the card. */
  art: string;
  boss: BranchBossRule['name'];
  texts: { title: string; name: string; quote: string; hint: string; skip: string };
  short: boolean;
  done: () => void;
}

const DEPTH = 180;
const ZOOM = 1.75;
const BAR_H = 64;
/** The card's two sunburst colours. */
const RAYS: Record<BranchBossRule['name'], [number, number]> = {
  tycoon: [0xa81e2c, 0x7a121f],
  lady: [0x8a3fb0, 0x632a86],
  tour: [0xe07a1c, 0xb85a0e],
  chef: [0x2766b8, 0x184a8c],
};
const GOLD = 0xffc93c;
const NIGHT = 0x2a1430;
const FAR = 1400;
/** The band under the boat climbs to the right by this much. */
const SLANT = -0.07;

/** A boss's entrance: he sails in, the camera closes on him, his card comes up. A tap anywhere ends it. */
export class BossIntro {
  private t = 0;
  private over = false;
  private carded = false;
  private screen: Phaser.GameObjects.Container;
  private dim: Phaser.GameObjects.Rectangle;
  private bars: Phaser.GameObjects.Graphics;
  private rings: Phaser.GameObjects.Graphics;
  private card: Phaser.GameObjects.Container;
  private rays: Phaser.GameObjects.Graphics;
  private ship: Phaser.GameObjects.Container;
  private words: Phaser.GameObjects.Container;
  private tap: Phaser.GameObjects.Zone;

  constructor(private scene: Phaser.Scene, private o: BossIntroOpts) {
    const { left, right } = edges(scene);
    const hw = (right - left) / 2;
    const say = (x: number, y: number, s: string, size: number, color: string, most: number) => {
      const w = text(scene, x, y, s, size, color, true);
      return w.setScale(Math.min(1, most / w.width));
    };

    this.dim = scene.add.rectangle(0, 0, FULL.w, FULL.h, 0x0a0618).setAlpha(0);

    const [light, dark] = RAYS[o.boss];
    this.rays = scene.add.graphics({ x: -230, y: 0 });
    this.rays.fillStyle(light, 1).fillCircle(0, 0, FAR);
    this.rays.fillStyle(dark, 1);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      this.rays.fillTriangle(0, 0, Math.cos(a) * FAR, Math.sin(a) * FAR, Math.cos(a + Math.PI / 18) * FAR, Math.sin(a + Math.PI / 18) * FAR);
    }
    const band = scene.add.graphics();
    const slab = (color: number, top: number, bottom: number) => band.fillStyle(color, 1).fillPoints([
      new Phaser.Geom.Point(-FAR, top - FAR * SLANT), new Phaser.Geom.Point(FAR, top + FAR * SLANT),
      new Phaser.Geom.Point(FAR, bottom + FAR * SLANT), new Phaser.Geom.Point(-FAR, bottom - FAR * SLANT),
    ], true);
    slab(GOLD, 84, 100);
    slab(NIGHT, 98, 290);
    slab(GOLD, 288, 294);

    const shadow = scene.add.image(12, 14, o.art).setTintFill(0x1a0a20).setAlpha(0.4);
    const ship = scene.add.image(0, 0, o.art);
    const size = 780 / ship.width;
    this.ship = scene.add.container(0, 0, [shadow.setScale(size), ship.setScale(size)]);

    const cx = (170 + hw) / 2;
    const most = hw - 170 - 20;
    this.words = scene.add.container(0, 0, [
      say(cx, -205, o.texts.title, 40, TXT.gold, most),
      say(cx, -105, o.texts.name, 118, '#ffffff', most),
      say(250, 148, `“${o.texts.quote}”`, 46, '#ffffff', 720).setRotation(SLANT),
      say(254, 216, o.texts.hint, 34, TXT.gold, 740).setRotation(SLANT),
    ]);
    this.card = scene.add.container(0, 0, [this.rays, band, this.ship, this.words]).setAlpha(0);

    this.bars = scene.add.graphics();
    const skip = text(scene, hw - 60, H / 2 - 34, o.texts.skip, 24, '#ffffff', true).setOrigin(1, 0.5);
    this.screen = scene.add.container(0, 0, [this.dim, this.card, this.bars, skip]).setDepth(DEPTH);
    this.rings = scene.add.graphics().setDepth(22);
    this.tap = scene.add.zone(FULL.x, FULL.y, FULL.w, FULL.h).setOrigin(0).setDepth(DEPTH + 1).setInteractive();
    this.tap.on('pointerup', () => this.skip());
    sfx('go');
  }

  update(dt: number): void {
    if (this.over) return;
    this.t += dt;
    const { o, scene } = this;
    const f = introFrame(this.t, o.short);
    const { left } = edges(scene);
    const from = left - o.boatW / 2 - 20;
    o.boat.x = from + (o.boatX - from) * f.boat;
    if (f.done) {
      this.end();
      return;
    }

    // the camera closes on the boat; the card and the bars stay the size of the screen
    const cam = scene.cameras.main;
    const z = 1 + (ZOOM - 1) * f.zoom;
    const mx = W / 2 + (o.boatX - W / 2) * f.zoom;
    const my = H / 2 + (o.waterY - 60 - H / 2) * f.zoom;
    cam.setZoom(z).setScroll(mx - cam.width / 2, my - cam.height / 2);
    this.screen.setPosition(mx, my).setScale(1 / z);

    this.dim.setAlpha(0.45 * f.dim * (1 - f.card));
    const bar = BAR_H * f.bars;
    this.bars.clear().fillStyle(0x070310, 1);
    if (bar > 0) {
      this.bars.fillRect(FULL.x - W, -H / 2 - H, FULL.w + W, H + bar);
      this.bars.fillRect(FULL.x - W, H / 2 - bar, FULL.w + W, H);
    }

    const moor = o.short ? 0.7 : 1.4;
    this.rings.clear();
    for (const [x, late] of [[-0.3, 0], [0.3, 0.15], [0, 0.3]]) {
      const p = (this.t - moor - late) / 0.9;
      if (p <= 0 || p >= 1) continue;
      this.rings.lineStyle(5, 0xe8fbff, 0.8 * (1 - p)).strokeEllipse(o.boatX + x * o.boatW, o.waterY - 4, 40 + 150 * p, 8 + 16 * p);
    }

    if (f.card > 0 && !this.carded) {
      this.carded = true;
      sfx('win');
    }
    this.card.setAlpha(f.card);
    this.rays.rotation = this.t * 0.06;
    // the boat glides on across the card while it is up
    this.ship.setPosition(-250 - 420 * (1 - f.card) + 8 * this.t, -10 + 5 * Math.sin(this.t * 3));
    this.words.x = 320 * (1 - f.card);
  }

  skip(): void {
    this.t = Infinity;
    this.update(0);
  }

  private end(): void {
    this.over = true;
    const { left, top } = edges(this.scene);
    this.scene.cameras.main.setZoom(1).setScroll(left, top);
    this.screen.destroy();
    this.rings.destroy();
    this.tap.destroy();
    this.o.done();
  }
}
