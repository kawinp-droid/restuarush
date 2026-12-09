import type Phaser from 'phaser';
import type { Ticket } from '../core/contest/stage';
import { contestImage } from './contestArt';
import { castKey } from '../core/contest/cast';
import type { ContestMode } from '../core/contest/progress';
import { bar, text, TXT } from './ui';

/** Full-body size: the counter hides the lower half. */
export const CHEF_W = 170;
export const CHEF_H = 400;
/** How far above the root the head is (where the order card and bar sit). */
const HEAD_Y = -CHEF_H / 2 + 6;
const ENTER_X = 1400;

type Mood = 'walk' | 'idle' | 'angry';

/**
 * A head chef at the pass for one ticket: walks in from the right (bobbing like the server helper),
 * stands with the dish card over his head and a patience bar, and gets angry when it runs low.
 */
export class ChefView {
  readonly root: Phaser.GameObjects.Container;
  private body: Phaser.GameObjects.GameObject & { destroy(): void } | null = null;
  private mood: Mood | null = null;
  private readonly bars: Phaser.GameObjects.Graphics;
  private stepT = 0;
  private leaving = false;
  private hovered = false;
  private glow: Phaser.FX.Glow | null = null;

  constructor(private scene: Phaser.Scene, readonly ticket: Ticket, private spotX: number, private baseY: number, onTap: () => void,
    parent?: Phaser.GameObjects.Container, private mode: ContestMode = 'normal') {
    this.root = scene.add.container(ENTER_X, baseY).setDepth(20);
    parent?.add(this.root);
    const card = contestImage(scene, 0, HEAD_Y - 42, `dish_${ticket.dish}`, 88, 56);
    this.bars = scene.add.graphics();
    this.root.add([card as Phaser.GameObjects.GameObject, this.bars]);
    // the tap area is the visible upper half (head, card, chest)
    const hit = scene.add.rectangle(0, HEAD_Y + 40, CHEF_W, 260, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    hit.on('pointerup', onTap);
    this.root.add(hit);
    this.setMood('walk');
  }

  private setMood(m: Mood): void {
    if (this.mood === m) return;
    this.mood = m;
    this.body?.destroy();
    const img = contestImage(this.scene, 0, 0, castKey(this.mode, `chef_${this.ticket.chef}_${m}`), CHEF_W, CHEF_H);
    // the walking pictures face right: flip them while walking in (leftwards), not when leaving
    if (m === 'walk' && !this.leaving && 'setFlipX' in img) (img as unknown as Phaser.GameObjects.Image).setFlipX(true);
    this.body = img as unknown as Phaser.GameObjects.GameObject & { destroy(): void };
    this.root.addAt(this.body, 0);
    if (this.hovered) this.setGlow(true);
  }

  /** Follow the ticket: walking in while `walkLeft` > 0, then standing with the patience bar. */
  sync(dt: number, walkSec: number): void {
    if (this.leaving) return;
    const t = this.ticket;
    const f = walkSec > 0 ? 1 - t.walkLeft / walkSec : 1;
    const walking = t.walkLeft > 0;
    if (walking) this.stepT += dt;
    const frac = t.patienceMax > 0 ? Math.max(0, t.patience / t.patienceMax) : 0;
    const angry = !walking && frac < 0.3;
    // an angry chef can't stand still: a small shake that grows as patience runs out
    const shake = angry ? (Math.random() - 0.5) * (1 - frac / 0.3) * 8 : 0;
    this.root.x = ENTER_X + (this.spotX - ENTER_X) * Math.min(1, f) + shake;
    this.root.y = this.baseY - (walking ? Math.abs(Math.sin(this.stepT * 12)) * 8 : 0);
    this.setMood(walking ? 'walk' : angry ? 'angry' : 'idle');
    this.bars.clear();
    if (!walking) bar(this.bars, 0, HEAD_Y - 8, 80, 10, frac, frac < 0.3 ? 0xff5d6c : frac < 0.6 ? 0xffd23f : 0x5ee07a);
  }

  /** A short line over the chef's head (the order called out, "faster!"). */
  shout(line: string, color = '#ffffff'): void {
    // over the order card, on a dark tag so it reads against anything
    const w = text(this.scene, 0, HEAD_Y - 42, line, 24, color, true).setStroke('#2a1430', 0).setBackgroundColor('#1b1028').setPadding(10, 5, 10, 5);
    this.root.add(w);
    this.scene.tweens.add({ targets: w, y: HEAD_Y - 52, alpha: 0, delay: 1100, duration: 400, onComplete: () => w.destroy() });
  }

  /** Picked out while a finished plate is dragged over him: bigger, glowing and in front of the others. */
  hover(on: boolean): void {
    if (this.leaving || on === this.hovered) return;
    this.hovered = on;
    this.scene.tweens.killTweensOf(this.root);
    this.scene.tweens.add({ targets: this.root, scale: on ? 1.12 : 1, duration: 120, ease: 'Back.out' });
    if (on) this.root.parentContainer?.bringToTop(this.root);
    this.setGlow(on);
  }

  private setGlow(on: boolean): void {
    const fx = (this.body as unknown as Phaser.GameObjects.Image | null)?.preFX;
    if (this.glow) { fx?.remove(this.glow); this.glow = null; }
    if (on && fx) this.glow = fx.addGlow(0xffd23f, 6, 0, false, 0.1, 12);
  }

  /** Walk out to the right; `mad` shows an angry word first. */
  leave(mad: string | null): void {
    if (this.leaving) return;
    this.leaving = true;
    this.hovered = false;
    this.root.setScale(1);
    this.setGlow(false);
    this.bars.clear();
    if (mad) {
      this.setMood('angry');
      const w = text(this.scene, 0, HEAD_Y - 42, mad, 30, TXT.bad, true).setStroke('#2a1430', 0).setBackgroundColor('#1b1028').setPadding(10, 5, 10, 5);
      this.root.add(w);
    } else {
      this.setMood('walk');
    }
    this.scene.tweens.add({ targets: this.root, x: ENTER_X, delay: mad ? 500 : 150, duration: 700, onComplete: () => this.root.destroy() });
  }
}
