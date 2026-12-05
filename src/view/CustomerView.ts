import Phaser from 'phaser';
import type { Customer } from '../core/customers';
import { BUBBLE_TOP, COUNTER_Y, CUSTOMER_HIT_W, CUSTOMER_Y } from './layout';
import { fit, RASTER } from './art';
import { itemIcon } from './items';
import { bar, COLORS, text } from './ui';

const BUBBLE_X = 72;

/** Order icon size: big enough to tell the burger's layers and the scoops apart on a phone. */
const ICON = 80;

interface BubbleLayout { bw: number; bh: number; at(i: number): { cx: number; cy: number } }

/** One or two columns of order icons. */
function bubbleLayout(n: number): BubbleLayout {
  const cols = n > 1 ? 2 : 1;
  const rows = Math.ceil(n / cols);
  const cellW = ICON + 12;
  const cellH = ICON + 8;
  return {
    bw: cols * cellW + 16,
    bh: rows * cellH + 16,
    at: (i) => ({ cx: 8 + cellW * (i % cols) + cellW / 2, cy: 8 + cellH * Math.floor(i / cols) + cellH / 2 }),
  };
}

export class CustomerView {
  readonly root: Phaser.GameObjects.Container;
  private face: Phaser.GameObjects.Image;
  private body: Phaser.GameObjects.Image;
  private icons: Phaser.GameObjects.Container[] = [];
  private checks: Phaser.GameObjects.Text[] = [];
  private barG: Phaser.GameObjects.Graphics;
  private bubbleBottom = 0;
  private bubbleW = 0;
  private faceKey = 'face_happy';
  private moodPrefix: string | null;

  constructor(private scene: Phaser.Scene, readonly x: number, readonly customer: Customer) {
    const big = customer.type === 'bigOrder';
    const bodyW = big ? 146 : 128;
    const n = (customer.id % 5) + 1;
    // AI art has one picture per mood; the SVG fallback is a body plus a face overlay
    this.moodPrefix = RASTER[`customer_${n}_happy`] ? `customer_${n}_` : null;
    this.body = scene.add.image(0, 0, this.moodPrefix ? `${this.moodPrefix}happy` : `customer_${n}`);
    if (this.moodPrefix) fit(this.body, bodyW + 12, big ? 176 : 164);
    else this.body.setDisplaySize(bodyW, bodyW * (140 / 120));
    // Face overlay shares the body's 120x140 frame.
    this.face = scene.add.image(0, 0, 'face_happy').setDisplaySize(this.body.displayWidth, this.body.displayHeight);
    this.face.setVisible(!this.moodPrefix);
    const parts: Phaser.GameObjects.GameObject[] = [this.body, this.face];
    if (customer.type === 'impatient') {
      parts.push(fit(scene.add.image(this.body.displayWidth * 0.36, -this.body.displayHeight * 0.3, 'sweat'), 26, 30));
    }
    const bodyC = scene.add.container(0, CUSTOMER_Y, parts);

    // Order bubble to the right of the customer, tail pointing at them.
    const items = customer.order.items;
    const L = bubbleLayout(items.length);
    const { bw, bh } = L;
    this.bubbleBottom = bh;
    this.bubbleW = bw;
    const bub = scene.add.graphics();
    const ty = Math.min(bh - 24, 44);
    bub.fillStyle(0x000000, 0.3).fillRoundedRect(3, 6, bw, bh, 18);
    bub.fillStyle(COLORS.ink, 1).fillRoundedRect(-3, -3, bw + 6, bh + 6, 20);
    bub.fillTriangle(0, ty - 15, 0, ty + 15, -20, ty + 4);
    bub.fillStyle(0xffffff, 1).fillRoundedRect(0, 0, bw, bh, 18);
    bub.fillTriangle(2, ty - 11, 2, ty + 11, -15, ty + 4);
    bub.fillStyle(0xe8e2ff, 1).fillRoundedRect(0, bh - 12, bw, 12, { tl: 0, tr: 0, bl: 18, br: 18 });
    const bubbleParts: Phaser.GameObjects.GameObject[] = [bub];
    items.forEach((it, i) => {
      const { cx, cy } = L.at(i);
      const icon = itemIcon(scene, it, ICON);
      icon.setPosition(cx, cy);
      const check = text(scene, cx + ICON * 0.3, cy + ICON * 0.22, '✓', 34, '#3bc45a', true).setVisible(false);
      this.icons.push(icon);
      this.checks.push(check);
      bubbleParts.push(icon, check);
    });
    const bubbleC = scene.add.container(BUBBLE_X, BUBBLE_TOP, bubbleParts);

    this.barG = scene.add.graphics();
    this.root = scene.add.container(x, 0, [bodyC, bubbleC, this.barG]);
    this.root.setDepth(10);
    // Body sits behind the counter (counter drawn at depth 20).
    this.root.setAlpha(0);
    this.root.y = 30;
    scene.tweens.add({ targets: this.root, alpha: 1, y: 0, duration: 260, ease: 'Back.Out' });
    this.sync();
  }

  bounds(): Phaser.Geom.Rectangle {
    return new Phaser.Geom.Rectangle(this.x - 70, BUBBLE_TOP, CUSTOMER_HIT_W, COUNTER_Y - BUBBLE_TOP);
  }

  sync(): void {
    const c = this.customer;
    c.order.served.forEach((s, i) => {
      this.icons[i].setAlpha(s ? 0.35 : 1);
      this.checks[i].setVisible(s);
    });
    const frac = c.patienceLeft / c.patienceMax;
    const color = frac > 0.5 ? COLORS.lettuce : frac > 0.25 ? COLORS.mustard : COLORS.tomato;
    this.barG.clear();
    bar(this.barG, BUBBLE_X + this.bubbleW / 2, BUBBLE_TOP + this.bubbleBottom + 14, Math.max(84, this.bubbleW - 20), 10, frac, color);
    const key = frac > 0.5 ? 'face_happy' : frac > 0.25 ? 'face_ok' : 'face_angry';
    if (key !== this.faceKey) this.setMood(key);
  }

  private setMood(key: string): void {
    this.faceKey = key;
    if (this.moodPrefix) this.body.setTexture(this.moodPrefix + key.slice(5));
    else this.face.setTexture(key);
  }

  reject(): void {
    const x = this.root.x;
    this.scene.tweens.add({ targets: this.root, x: x + 10, duration: 45, yoyo: true, repeat: 2, onComplete: () => { this.root.x = x; } });
  }

  leaveAngry(): void {
    this.setMood('face_angry');
    this.scene.tweens.add({ targets: this.root, alpha: 0, y: this.root.y + 40, duration: 400, onComplete: () => this.root.destroy() });
  }

  leaveHappy(): void {
    this.setMood('face_happy');
    this.scene.tweens.add({ targets: this.root, alpha: 0, y: this.root.y - 30, duration: 350, delay: 150, onComplete: () => this.root.destroy() });
  }
}
