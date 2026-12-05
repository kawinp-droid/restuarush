import Phaser from 'phaser';
import type { Soda } from '../core/stations';
import type { KitchenStats } from '../core/types';
import { fit } from './art';
import { makeDraggable, type DropTarget } from './drag';
import { SODA, SODA_CUP } from './layout';
import { bar, COLORS } from './ui';

export class SodaView {
  private g: Phaser.GameObjects.Graphics;
  private cup: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, private soda: Soda, private stats: KitchenStats, h: {
    onTap: () => void; onCupDrop: (t: DropTarget) => boolean; targets: () => DropTarget[];
  }) {
    const m = fit(scene.add.image(SODA.x, SODA.y, 'soda_machine'), 124, 136).setDepth(30);
    m.setInteractive({ useHandCursor: true }).on('pointerup', h.onTap);
    this.g = scene.add.graphics().setDepth(32);
    this.cup = fit(scene.add.image(SODA_CUP.x, SODA_CUP.y, 'soda_cup'), 100, 112).setDepth(33);
    this.cup.setInteractive({ useHandCursor: true });
    makeDraggable(scene, this.cup, { canDrag: () => soda.phase === 'full', targets: h.targets, onDrop: h.onCupDrop });
  }

  sync(): void {
    this.g.clear();
    const s = this.soda;
    this.cup.setVisible(s.phase !== 'empty');
    this.cup.setAlpha(s.phase === 'full' ? 1 : 0.5);
    if (s.phase === 'filling') bar(this.g, SODA_CUP.x, SODA_CUP.y + 54, 90, 10, s.t / this.stats.sodaFillSec, COLORS.sky);
  }
}
