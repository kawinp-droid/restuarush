import Phaser from 'phaser';
import type { Customer } from '../core/customers';
import { BUBBLE_TOP, COUNTER_Y, CUSTOMER_HIT_W, CUSTOMER_Y } from './layout';
import { itemIcon } from './items';
import { bar, COLORS, text } from './ui';

const ICON = 62;
const BUBBLE_W = 160;

export class CustomerView {
  readonly root: Phaser.GameObjects.Container;
  private face: Phaser.GameObjects.Image;
  private body: Phaser.GameObjects.Image;
  private icons: Phaser.GameObjects.Container[] = [];
  private checks: Phaser.GameObjects.Text[] = [];
  private barG: Phaser.GameObjects.Graphics;
  private bubbleBottom = 0;
  private faceKey = 'face_happy';

  constructor(private scene: Phaser.Scene, readonly x: number, readonly customer: Customer) {
    const big = customer.type === 'bigOrder';
    const bodyW = big ? 150 : 128;
    this.body = scene.add.image(0, 0, `customer_${(customer.id % 5) + 1}`);
    this.body.setDisplaySize(bodyW, bodyW * (140 / 120));
    // Face overlay shares the body's 120x140 frame.
    this.face = scene.add.image(0, 0, 'face_happy').setDisplaySize(this.body.displayWidth, this.body.displayHeight);
    const parts: Phaser.GameObjects.GameObject[] = [this.body, this.face];
    if (customer.type === 'impatient') {
      parts.push(scene.add.image(bodyW * 0.38, -this.body.displayHeight * 0.32, 'sweat').setDisplaySize(26, 29));
    }
    const bodyC = scene.add.container(0, CUSTOMER_Y - BUBBLE_TOP + 20, parts);

    // Order bubble
    const items = customer.order.items;
    const cols = items.length > 1 ? 2 : 1;
    const rows = Math.ceil(items.length / cols);
    const bw = cols === 1 ? 100 : BUBBLE_W;
    const bh = rows * (ICON + 8) + 16;
    this.bubbleBottom = bh;
    const bub = scene.add.graphics();
    bub.fillStyle(0x000000, 0.3).fillRoundedRect(-bw / 2 + 3, 6, bw, bh, 18);
    bub.fillStyle(COLORS.ink, 1).fillRoundedRect(-bw / 2 - 3, -3, bw + 6, bh + 6, 20);
    bub.fillTriangle(-15, bh, 15, bh, 0, bh + 20);
    bub.fillStyle(0xffffff, 1).fillRoundedRect(-bw / 2, 0, bw, bh, 18);
    bub.fillTriangle(-11, bh - 2, 11, bh - 2, 0, bh + 15);
    bub.fillStyle(0xe8e2ff, 1).fillRoundedRect(-bw / 2, bh - 12, bw, 12, { tl: 0, tr: 0, bl: 18, br: 18 });
    const bubbleParts: Phaser.GameObjects.GameObject[] = [bub];
    items.forEach((it, i) => {
      const cx = cols === 1 ? 0 : (i % 2 === 0 ? -1 : 1) * (ICON / 2 + 6);
      const cy = 8 + (ICON + 8) * Math.floor(i / cols) + ICON / 2 + 4;
      const icon = itemIcon(scene, it, ICON);
      icon.setPosition(cx, cy);
      const check = text(scene, cx + 18, cy + 14, '✓', 34, '#3bc45a', true).setVisible(false);
      this.icons.push(icon);
      this.checks.push(check);
      bubbleParts.push(icon, check);
    });
    const bubbleC = scene.add.container(0, 0, bubbleParts);

    this.barG = scene.add.graphics();
    this.root = scene.add.container(x, BUBBLE_TOP, [bodyC, bubbleC, this.barG]);
    this.root.setDepth(10);
    // Body sits behind the counter: mask by depth ordering in the scene (counter drawn at depth 20).
    this.root.setAlpha(0);
    this.root.y += 30;
    scene.tweens.add({ targets: this.root, alpha: 1, y: BUBBLE_TOP, duration: 260, ease: 'Back.Out' });
    this.sync();
  }

  bounds(): Phaser.Geom.Rectangle {
    return new Phaser.Geom.Rectangle(this.x - CUSTOMER_HIT_W / 2, BUBBLE_TOP, CUSTOMER_HIT_W, COUNTER_Y - BUBBLE_TOP);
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
    bar(this.barG, 0, this.bubbleBottom + 30, 120, 12, frac, color);
    const key = frac > 0.5 ? 'face_happy' : frac > 0.25 ? 'face_ok' : 'face_angry';
    if (key !== this.faceKey) {
      this.faceKey = key;
      this.face.setTexture(key);
    }
  }

  reject(): void {
    const x = this.root.x;
    this.scene.tweens.add({ targets: this.root, x: x + 10, duration: 45, yoyo: true, repeat: 2, onComplete: () => { this.root.x = x; } });
  }

  leaveAngry(): void {
    this.face.setTexture('face_angry');
    this.scene.tweens.add({ targets: this.root, alpha: 0, y: this.root.y + 40, duration: 400, onComplete: () => this.root.destroy() });
  }

  leaveHappy(): void {
    this.face.setTexture('face_happy');
    this.scene.tweens.add({ targets: this.root, alpha: 0, y: this.root.y - 30, duration: 350, delay: 150, onComplete: () => this.root.destroy() });
  }
}
