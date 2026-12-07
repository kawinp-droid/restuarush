import Phaser from 'phaser';
import type { Customer } from '../core/customers';
import { BUBBLE_TOP, COUNTER_Y, CUSTOMER_HIT_W, CUSTOMER_Y } from './layout';
import { fit, RASTER } from './art';
import { itemIcon } from './items';
import { orderSlots } from '../core/order';
import { bar, COLORS, text } from './ui';
import { regularDef } from '../core/regulars';
import { t } from '../i18n';

const BUBBLE_X = 64;

/** Order icon size: big enough to tell the burger's layers and the scoops apart on a phone. */
const ICON = 90;

interface BubbleLayout { bw: number; bh: number; at(i: number): { cx: number; cy: number } }

const VIP_RED = 0xe0283a;
/** The rider's jacket green: frames a delivery ticket. */
const RIDER_GREEN = 0x2fa84f;
const FRIEND_PINK = 0xff5fa2;
/** The secret critic's coat: frames his odd order. */
const CRITIC_INK = 0x3a2a5c;
/** A boss's order: a thick orange frame. */
const BOSS_ORANGE = 0xff8a1f;

/** How far each stacked copy of a drink or ice cream peeks out. */
const STACK_DX = 10;
const STACK_DY = 8;

/** One or two columns of order slots. */
function bubbleLayout(n: number): BubbleLayout {
  const cols = n > 1 ? 2 : 1;
  const rows = Math.ceil(n / cols);
  const cellW = ICON + 6;
  const cellH = ICON + 4;
  return {
    bw: cols * cellW + 12,
    bh: rows * cellH + 14,
    at: (i) => ({ cx: 6 + cellW * (i % cols) + cellW / 2, cy: 6 + cellH * Math.floor(i / cols) + cellH / 2 }),
  };
}

export class CustomerView {
  readonly root: Phaser.GameObjects.Container;
  private face: Phaser.GameObjects.Image;
  private body: Phaser.GameObjects.Image;
  private icons: Phaser.GameObjects.Container[] = [];
  private checks: Phaser.GameObjects.Text[] = [];
  private counts: Phaser.GameObjects.Text[] = [];
  private slots: number[][] = [];
  private barG: Phaser.GameObjects.Graphics;
  private bubbleBottom = 0;
  private bubbleW = 0;
  /** The secret critic: his odd order pays three times. */
  readonly critic: boolean;
  private faceKey = 'face_happy';
  private moodPrefix: string | null;
  private bodyC: Phaser.GameObjects.Container;
  /** Delivery only: the bag on the counter, and the rider's countdown. */
  private bag: Phaser.GameObjects.Container | null = null;
  private eta: Phaser.GameObjects.Text | null = null;
  private bagImg: Phaser.GameObjects.Image | null = null;
  private arriveMax = 0;
  /** A boss: courses eaten of all he wants, shown under the order. */
  private fullness: { eaten: number; total: number; label: Phaser.GameObjects.Text } | null = null;

  /** `friend`: hearts with this regular (0-3), shown on their tag. */
  /** `instant`: no walk-in (a boss's next course). */
  constructor(private scene: Phaser.Scene, readonly x: number, readonly customer: Customer, friend = 0, instant = false) {
    this.critic = customer.type === 'critic';
    const boss = customer.boss;
    const big = customer.type === 'bigOrder';
    const bodyW = big ? 146 : 128;
    const n = (customer.id % 5) + 1;
    // AI art has one picture per mood; the SVG fallback is a body plus a face overlay
    const art = boss ? `boss_${boss}` : customer.regular ? regularDef(customer.regular).art : customer.type === 'critic' ? 'critic' : `customer_${n}`;
    this.moodPrefix = RASTER[`${art}_happy`] ? `${art}_` : null;
    this.body = scene.add.image(0, 0, this.moodPrefix ? `${this.moodPrefix}happy` : `customer_${n}`);
    if (this.moodPrefix) fit(this.body, boss ? 240 : bodyW + 12, boss ? 236 : big ? 176 : 164);
    else this.body.setDisplaySize(bodyW, bodyW * (140 / 120));
    // Face overlay shares the body's 120x140 frame.
    this.face = scene.add.image(0, 0, 'face_happy').setDisplaySize(this.body.displayWidth, this.body.displayHeight);
    this.face.setVisible(!this.moodPrefix);
    const parts: Phaser.GameObjects.GameObject[] = [this.body, this.face];
    if (customer.type === 'impatient') {
      parts.push(fit(scene.add.image(this.body.displayWidth * 0.36, -this.body.displayHeight * 0.3, 'sweat'), 26, 30));
    }
    if (customer.regular) {
      // a regular's tag: a heart per friendship level
      const tag = scene.add.graphics().fillStyle(COLORS.ink, 1).fillRoundedRect(-40, -13, 80, 28, 12);
      tag.fillStyle(FRIEND_PINK, 1).fillRoundedRect(-38, -11, 76, 24, 10);
      const hearts = text(scene, 0, 1, '♥'.repeat(friend) + '♡'.repeat(3 - friend), 18, '#ffffff', true).setOrigin(0.5);
      parts.push(scene.add.container(0, -this.body.displayHeight * 0.5 + 4, [tag, hearts]));
    }
    const bodyC = scene.add.container(0, CUSTOMER_Y, parts);
    this.bodyC = bodyC;
    const delivery = customer.delivery;
    if (delivery && delivery.arriveIn > 0) {
      // only the ticket and the bag for now: the rider comes later
      bodyC.setVisible(false);
      this.arriveMax = delivery.arriveIn;
      this.bag = this.makeBag(x);
    }

    // Order bubble to the right of the customer, tail pointing at them.
    const items = customer.order.items;
    this.slots = orderSlots(items);
    const L = bubbleLayout(this.slots.length);
    const { bw, bh } = L;
    // VIP (the impatient customer): a thick red frame says "serve me first"
    const vip = customer.type === 'impatient';
    const critic = this.critic;
    const frame = vip ? VIP_RED : delivery ? RIDER_GREEN : critic ? CRITIC_INK : boss ? BOSS_ORANGE : COLORS.ink;
    const fw = vip || delivery || critic || boss ? 6 : 3;
    this.bubbleBottom = bh;
    this.bubbleW = bw;
    const bub = scene.add.graphics();
    const ty = Math.min(bh - 24, 44);
    bub.fillStyle(0x000000, 0.3).fillRoundedRect(3, 6, bw, bh, 18);
    bub.fillStyle(frame, 1).fillRoundedRect(-fw, -fw, bw + 2 * fw, bh + 2 * fw, 18 + fw);
    bub.fillTriangle(0, ty - 15 - fw, 0, ty + 15 + fw, -20 - fw, ty + 4);
    bub.fillStyle(0xffffff, 1).fillRoundedRect(0, 0, bw, bh, 18);
    bub.fillTriangle(2, ty - 11, 2, ty + 11, -15, ty + 4);
    bub.fillStyle(vip ? 0xffe1e3 : delivery ? 0xdcf5e2 : critic ? 0xe2dcf0 : boss ? 0xffe6cc : 0xe8e2ff, 1).fillRoundedRect(0, bh - 12, bw, 12, { tl: 0, tr: 0, bl: 18, br: 18 });
    const bubbleParts: Phaser.GameObjects.GameObject[] = [bub];
    if (vip) {
      // on the bottom edge: the top bar would hide a tag above the bubble
      const tag = scene.add.graphics().fillStyle(VIP_RED, 1).fillRoundedRect(bw / 2 - 28, bh - 14, 56, 22, 9);
      bubbleParts.push(tag, text(scene, bw / 2, bh - 3, 'VIP', 18, '#ffffff', true).setOrigin(0.5));
    } else if (delivery) {
      const tag = scene.add.graphics().fillStyle(RIDER_GREEN, 1).fillRoundedRect(bw / 2 - 60, bh - 14, 120, 24, 10);
      bubbleParts.push(tag, text(scene, bw / 2, bh - 2, t('rider.tag'), 17, '#ffffff', true).setOrigin(0.5));
    } else if (boss) {
      const tag = scene.add.graphics().fillStyle(BOSS_ORANGE, 1).fillRoundedRect(bw / 2 - 40, bh - 14, 80, 24, 10);
      bubbleParts.push(tag, text(scene, bw / 2, bh - 2, t('boss.tag'), 17, '#ffffff', true).setOrigin(0.5));
    } else if (critic) {
      const tag = scene.add.graphics().fillStyle(CRITIC_INK, 1).fillRoundedRect(bw / 2 - 62, bh - 14, 124, 24, 10);
      bubbleParts.push(tag, text(scene, bw / 2, bh - 2, t('critic.tag'), 17, '#ffd23f', true).setOrigin(0.5));
    }
    if (customer.rush) {
      // came in the rush hour: pays double
      const tag = scene.add.graphics().fillStyle(COLORS.ink, 1).fillCircle(bw + 2, bh - 4, 25).fillStyle(0xffd23f, 1).fillCircle(bw + 2, bh - 4, 22);
      bubbleParts.push(tag, text(scene, bw + 2, bh - 5, '×2', 22, '#ffffff', true).setOrigin(0.5));
    }
    this.icons = items.map(() => null as unknown as Phaser.GameObjects.Container);
    this.slots.forEach((slot, si) => {
      const { cx, cy } = L.at(si);
      const n = slot.length;
      // the same drink or ice cream stacks: copies peek out up and to the left, the front one on top
      const size = n > 1 ? ICON - 8 : ICON;
      for (let k = n - 1; k >= 0; k--) {
        const icon = itemIcon(scene, items[slot[k]], size);
        icon.setPosition(cx - k * STACK_DX + ((n - 1) * STACK_DX) / 2, cy - k * STACK_DY + ((n - 1) * STACK_DY) / 2);
        this.icons[slot[k]] = icon;
        bubbleParts.push(icon);
      }
      const count = text(scene, cx + ICON * 0.36, cy + ICON * 0.32, '', 26, '#ffffff', true).setOrigin(0.5).setStroke('#2a1430', 6);
      count.setVisible(n > 1);
      this.counts.push(count);
      const check = text(scene, cx + ICON * 0.3, cy + ICON * 0.22, '✓', 34, '#3bc45a', true).setVisible(false);
      this.checks.push(check);
      bubbleParts.push(count, check);
    });
    const bubbleC = scene.add.container(BUBBLE_X, BUBBLE_TOP, bubbleParts);

    this.barG = scene.add.graphics();
    const rootParts: Phaser.GameObjects.GameObject[] = [bodyC, bubbleC, this.barG];
    this.root = scene.add.container(x, 0, rootParts);
    this.root.setDepth(10);
    // Body sits behind the counter (counter drawn at depth 20).
    if (!instant) {
      this.root.setAlpha(0);
      this.root.y = 30;
      scene.tweens.add({ targets: this.root, alpha: 1, y: 0, duration: 260, ease: 'Back.Out' });
    }
    if (this.bag) scene.tweens.add({ targets: this.bag, alpha: 1, duration: 260 });
    this.sync();
  }

  /** A boss's fullness: an orange bar and "full 2/4" under the patience bar. */
  setFullness(eaten: number, total: number): void {
    if (!this.fullness) {
      const label = text(this.scene, BUBBLE_X + this.bubbleW / 2, BUBBLE_TOP + this.bubbleBottom + 62, '', 22, '#ffffff', true).setStroke('#2a1430', 6);
      this.root.add(label);
      this.fullness = { eaten, total, label };
    }
    this.fullness.eaten = eaten;
    this.fullness.total = total;
    this.fullness.label.setText(t('boss.bar', { n: eaten, max: total }));
    this.sync();
  }

  /** A paper takeaway bag standing on the counter in front of the slot. */
  private makeBag(x: number): Phaser.GameObjects.Container {
    const shadow = this.scene.add.graphics().fillStyle(0x000000, 0.25).fillEllipse(0, 2, 84, 12);
    // open bag while packing; it closes (delivery_bag_full) once the order is complete
    this.bagImg = fit(this.scene.add.image(0, 0, 'delivery_bag'), 74, 100).setOrigin(0.5, 1);
    // where the rider will stand: how long until he comes
    this.eta = text(this.scene, 0, -this.bagImg.displayHeight - 22, '', 24, '#ffffff', true).setOrigin(0.5).setStroke('#2a1430', 6);
    return this.scene.add.container(x, COUNTER_Y + 16, [shadow, this.bagImg, this.eta]).setDepth(21).setAlpha(0);
  }

  /** The rider for this delivery has come: he steps up behind the bag. */
  riderArrive(): void {
    this.eta?.setVisible(false);
    this.bodyC.setVisible(true).setAlpha(0).setY(CUSTOMER_Y + 30);
    this.scene.tweens.add({ targets: this.bodyC, alpha: 1, y: CUSTOMER_Y, duration: 260, ease: 'Back.Out' });
  }

  destroy(): void {
    this.root.destroy();
    this.bag?.destroy();
  }

  bounds(): Phaser.Geom.Rectangle {
    return new Phaser.Geom.Rectangle(this.x - 70, BUBBLE_TOP, CUSTOMER_HIT_W, COUNTER_Y - BUBBLE_TOP);
  }

  sync(): void {
    const c = this.customer;
    c.order.served.forEach((s, i) => this.icons[i].setAlpha(s ? 0.35 : 1));
    this.slots.forEach((slot, si) => {
      const left = slot.filter((i) => !c.order.served[i]).length;
      // a stack shrinks as it is served; once all are served the front copy stays, faded, with a tick
      if (slot.length > 1) slot.forEach((i, k) => this.icons[i].setVisible(left === 0 ? k === 0 : !c.order.served[i]));
      this.checks[si].setVisible(left === 0);
      this.counts[si].setText(`×${left}`).setVisible(left > 1);
    });
    if (this.bagImg && c.order.served.every(Boolean) && this.bagImg.texture.key !== 'delivery_bag_full') {
      this.bagImg.setTexture('delivery_bag_full');
      fit(this.bagImg, 74, 100).setOrigin(0.5, 1);
    }
    this.barG.clear();
    const bx = BUBBLE_X + this.bubbleW / 2, by = BUBBLE_TOP + this.bubbleBottom + 14, bw = Math.max(84, this.bubbleW - 20);
    if (c.delivery && c.delivery.arriveIn > 0) {
      // before the rider: a blue bar runs down to his arrival
      bar(this.barG, bx, by, bw, 10, c.delivery.arriveIn / this.arriveMax, COLORS.sky);
      this.eta?.setText(t('rider.coming', { n: Math.ceil(c.delivery.arriveIn) }));
      return;
    }
    if (this.fullness) bar(this.barG, bx, by + 24, bw, 12, this.fullness.eaten / this.fullness.total, 0xff8a1f);
    const frac = c.patienceLeft / c.patienceMax;
    const color = frac > 0.5 ? COLORS.lettuce : frac > 0.25 ? COLORS.mustard : COLORS.tomato;
    bar(this.barG, bx, by, bw, 10, frac, color);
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
    // the rider rides off without it: the bag goes to waste
    if (this.bag) this.scene.tweens.add({ targets: this.bag, alpha: 0, angle: -20, duration: 400, onComplete: () => this.bag?.destroy() });
  }

  leaveHappy(): void {
    this.setMood('face_happy');
    this.scene.tweens.add({ targets: this.root, alpha: 0, y: this.root.y - 30, duration: 350, delay: 150, onComplete: () => this.root.destroy() });
    if (this.bag) this.scene.tweens.add({ targets: this.bag, alpha: 0, y: this.bag.y - 50, duration: 350, delay: 150, onComplete: () => this.bag?.destroy() });
  }
}
