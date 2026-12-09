import Phaser from 'phaser';
import type { Soda } from '../core/stations';
import type { KitchenStats } from '../core/types';
import { fit } from './art';
import { makeDraggable, type DropTarget } from './drag';
import { cupAt, MACHINE, sideItemH, sideItemW, SODA } from './layout';
import { bar, COLORS } from './ui';

/** Soda machine with one cup per owned tap. */
export class SodaView {
  private g: Phaser.GameObjects.Graphics;
  private cups: Phaser.GameObjects.Image[] = [];
  private spots = cupAt(1);
  /** Rises above the tray, so a lock dims it rather than covering it. */
  machine!: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, private sodas: Soda[], private stats: KitchenStats, h: {
    onTap: () => void; onCupDrop: (i: number, t: DropTarget) => boolean; targets: () => DropTarget[];
  }) {
    const m = this.machine = fit(scene.add.image(SODA.x, SODA.y, 'soda_machine'), MACHINE.w, MACHINE.h).setDepth(30);
    m.setInteractive({ useHandCursor: true }).on('pointerup', h.onTap);
    this.g = scene.add.graphics().setDepth(32);
    this.spots = cupAt(sodas.length);
    const box = sideItemW(sodas.length);
    sodas.forEach((s, i) => {
      const { x, y } = this.spots[i];
      const cup = fit(scene.add.image(x, y, 'soda_cup'), box, sideItemH(sodas.length)).setDepth(33);
      cup.setInteractive({ useHandCursor: true });
      makeDraggable(scene, cup, { canDrag: () => s.phase === 'full', targets: h.targets, onDrop: (t) => h.onCupDrop(i, t) });
      this.cups.push(cup);
    });
  }

  sync(): void {
    this.g.clear();
    this.sodas.forEach((s, i) => {
      const cup = this.cups[i];
      const { x, y } = this.spots[i];
      cup.setVisible(s.phase !== 'empty');
      cup.setAlpha(s.phase === 'full' ? 1 : 0.5);
      if (s.phase === 'filling') bar(this.g, x, y + sideItemH(this.sodas.length) / 2 + 2, sideItemW(this.sodas.length) - 4, 10, s.t / this.stats.sodaFillSec, COLORS.sky);
    });
  }
}
