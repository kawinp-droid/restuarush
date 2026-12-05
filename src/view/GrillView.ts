import Phaser from 'phaser';
import { grillPhaseDuration, type Grill, type GrillPhase } from '../core/stations';
import type { KitchenStats } from '../core/types';
import { makeDraggable, type DropTarget } from './drag';
import { fit } from './art';
import { GRILL } from './layout';
import { bar, COLORS } from './ui';

const TEX: Record<Exclude<GrillPhase, 'empty'>, string> = {
  side1: 'patty_side1', needFlip: 'patty_side1', side2: 'patty_cooked', done: 'patty_cooked', burnt: 'patty_burnt',
};

const PATTY_W = 82;
const PATTY_H = 50;
const BAR_DY = 38;

export interface GrillHandlers {
  onTapSlot: (i: number) => void;
  /** A done patty dropped on a plate, or a burnt one on the trash. */
  onPattyDrop: (i: number, target: DropTarget) => boolean;
  targets: () => DropTarget[];
}

export class GrillView {
  private tiles: Phaser.GameObjects.Image[] = [];
  private patties: Phaser.GameObjects.Image[] = [];
  private g: Phaser.GameObjects.Graphics;
  private pulses: (Phaser.Tweens.Tween | null)[] = [];

  constructor(private scene: Phaser.Scene, private grill: Grill, private stats: KitchenStats, h: GrillHandlers) {
    this.g = scene.add.graphics().setDepth(32);
    // Slots not bought yet: dim and locked, so the grill reads as "room to grow" rather than a gap.
    for (let i = grill.slots.length; i < GRILL.max; i++) {
      const { x, y } = GrillView.pos(i);
      fit(scene.add.image(x, y, 'grill_slot'), GRILL.cell, GRILL.cell).setDepth(30).setAlpha(0.3);
      fit(scene.add.image(x, y, 'lock'), 30, 30).setDepth(31).setAlpha(0.7);
    }
    grill.slots.forEach((_, i) => {
      const { x, y } = GrillView.pos(i);
      const t = fit(scene.add.image(x, y, 'grill_slot'), GRILL.cell, GRILL.cell).setDepth(30);
      t.setInteractive({ useHandCursor: true });
      t.on('pointerup', () => h.onTapSlot(i));
      this.tiles.push(t);
      // all patty phases share one canvas, so setTexture never changes the size
      const p = fit(scene.add.image(x, y, 'patty_raw'), PATTY_W, PATTY_H).setDepth(31).setVisible(false);
      p.setInteractive({ useHandCursor: true });
      makeDraggable(scene, p, {
        canDrag: () => grill.slots[i].phase === 'burnt' || grill.slots[i].phase === 'done',
        targets: h.targets,
        onDrop: (tg) => h.onPattyDrop(i, tg),
        onTap: () => h.onTapSlot(i),
      });
      this.patties.push(p);
      this.pulses.push(null);
    });
  }

  static pos(i: number): { x: number; y: number } {
    return { x: GRILL.x0 + (i % GRILL.cols) * GRILL.step, y: GRILL.y0 + Math.floor(i / GRILL.cols) * GRILL.step };
  }

  sync(): void {
    this.g.clear();
    this.grill.slots.forEach((s, i) => {
      const p = this.patties[i];
      const { x, y } = GrillView.pos(i);
      if (s.phase === 'empty') {
        p.setVisible(false);
        this.stopPulse(i);
        return;
      }
      p.setVisible(true).setTexture(TEX[s.phase]);
      const d = grillPhaseDuration(s.phase, this.stats);
      const left = d === null ? Infinity : d - s.t;
      if (s.phase === 'side1' || s.phase === 'side2') {
        bar(this.g, x, y + BAR_DY, 72, 8, s.t / (d ?? 1), COLORS.mustard);
      }
      const waiting = s.phase === 'needFlip' || s.phase === 'done';
      if (waiting) {
        this.startPulse(i);
        bar(this.g, x, y + BAR_DY, 72, 8, left / (d ?? 1), left < 1.5 ? COLORS.tomato : COLORS.lettuce);
        if (left < 1.5 && p.depth < 1000) p.x = x + Math.sin(this.scene.time.now / 30) * 3;
      } else {
        this.stopPulse(i);
        if (p.depth < 1000) p.x = x;
      }
      if (s.phase === 'needFlip') {
        this.g.lineStyle(5, COLORS.mustard, 1).strokeRoundedRect(x - GRILL.cell / 2, y - GRILL.cell / 2, GRILL.cell, GRILL.cell, 14);
      } else if (s.phase === 'done') {
        this.g.lineStyle(5, COLORS.lettuce, 1).strokeRoundedRect(x - GRILL.cell / 2, y - GRILL.cell / 2, GRILL.cell, GRILL.cell, 14);
      }
    });
  }

  private startPulse(i: number): void {
    if (this.pulses[i]) return;
    this.pulses[i] = this.scene.tweens.add({ targets: this.patties[i], scaleY: this.patties[i].scaleY * 1.12, duration: 300, yoyo: true, repeat: -1 });
  }

  private stopPulse(i: number): void {
    const tw = this.pulses[i];
    if (!tw) return;
    tw.stop();
    this.pulses[i] = null;
    fit(this.patties[i], PATTY_W, PATTY_H);
  }

  patty(i: number): Phaser.GameObjects.Image {
    return this.patties[i];
  }
}
