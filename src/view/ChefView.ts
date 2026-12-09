import type Phaser from 'phaser';
import type { Ticket } from '../core/contest/stage';
import { contestImage } from './contestArt';
import { bar, text, TXT } from './ui';

export const CHEF_W = 110;
export const CHEF_H = 170;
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

  constructor(private scene: Phaser.Scene, readonly ticket: Ticket, private spotX: number, private baseY: number, onTap: () => void) {
    this.root = scene.add.container(ENTER_X, baseY).setDepth(20);
    const card = contestImage(scene, 0, -CHEF_H / 2 - 52, `dish_${ticket.dish}`, 118, 66);
    this.bars = scene.add.graphics();
    this.root.add([card as Phaser.GameObjects.GameObject, this.bars]);
    const hit = scene.add.rectangle(0, -40, CHEF_W + 16, CHEF_H + 90, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    hit.on('pointerup', onTap);
    this.root.add(hit);
    this.setMood('walk');
  }

  private setMood(m: Mood): void {
    if (this.mood === m) return;
    this.mood = m;
    this.body?.destroy();
    const img = contestImage(this.scene, 0, 0, `chef_${this.ticket.chef}_${m}`, CHEF_W, CHEF_H);
    this.body = img as unknown as Phaser.GameObjects.GameObject & { destroy(): void };
    this.root.addAt(this.body, 0);
  }

  /** Follow the ticket: walking in while `walkLeft` > 0, then standing with the patience bar. */
  sync(dt: number, walkSec: number): void {
    if (this.leaving) return;
    const t = this.ticket;
    const f = walkSec > 0 ? 1 - t.walkLeft / walkSec : 1;
    this.root.x = ENTER_X + (this.spotX - ENTER_X) * Math.min(1, f);
    const walking = t.walkLeft > 0;
    if (walking) this.stepT += dt;
    this.root.y = this.baseY - (walking ? Math.abs(Math.sin(this.stepT * 12)) * 6 : 0);
    const frac = t.patienceMax > 0 ? Math.max(0, t.patience / t.patienceMax) : 0;
    this.setMood(walking ? 'walk' : frac < 0.3 ? 'angry' : 'idle');
    this.bars.clear();
    if (!walking) bar(this.bars, -CHEF_W / 2, -CHEF_H / 2 - 14, CHEF_W, 10, frac, frac < 0.3 ? 0xff5d6c : frac < 0.6 ? 0xffd23f : 0x5ee07a);
  }

  /** Walk out to the right; `mad` shows an angry word first. */
  leave(mad: string | null): void {
    if (this.leaving) return;
    this.leaving = true;
    this.bars.clear();
    if (mad) {
      this.setMood('angry');
      const w = text(this.scene, 0, -CHEF_H / 2 - 120, mad, 30, TXT.bad, true).setStroke('#2a1430', 6);
      this.root.add(w);
    } else {
      this.setMood('walk');
    }
    this.scene.tweens.add({ targets: this.root, x: ENTER_X, delay: mad ? 500 : 150, duration: 700, onComplete: () => this.root.destroy() });
  }
}
