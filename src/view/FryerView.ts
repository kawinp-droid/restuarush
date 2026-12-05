import Phaser from 'phaser';
import type { Fryer } from '../core/stations';
import type { KitchenStats } from '../core/types';
import { fit } from './art';
import { makeDraggable, type DropTarget } from './drag';
import { FRIES_READY, FRYER } from './layout';
import { bar, COLORS, text } from './ui';

export class FryerView {
  private g: Phaser.GameObjects.Graphics;
  private fries: Phaser.GameObjects.Image;
  private count: Phaser.GameObjects.Text;
  private machine: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, private fryer: Fryer, private stats: KitchenStats, h: {
    onTapFryer: () => void; onFriesDrop: (t: DropTarget) => boolean; targets: () => DropTarget[];
  }) {
    this.machine = scene.add.image(FRYER.x, FRYER.y, 'fryer').setDepth(30);
    fit(this.machine, 130, 136);
    this.machine.setInteractive({ useHandCursor: true });
    this.machine.on('pointerup', h.onTapFryer);
    this.g = scene.add.graphics().setDepth(32);
    this.fries = scene.add.image(FRIES_READY.x, FRIES_READY.y, 'fries').setDepth(33);
    fit(this.fries, 96, 96);
    this.fries.setInteractive({ useHandCursor: true });
    makeDraggable(scene, this.fries, { canDrag: () => fryer.phase === 'ready', targets: h.targets, onDrop: h.onFriesDrop });
    this.count = text(scene, FRIES_READY.x + 42, FRIES_READY.y - 40, '', 30, '#ffffff', true).setDepth(34).setStroke('#2a1430', 6);
  }

  sync(): void {
    this.g.clear();
    const ready = this.fryer.phase === 'ready';
    this.fries.setVisible(ready);
    this.count.setVisible(ready && this.fryer.portions > 1).setText(`x${this.fryer.portions}`);
    if (this.fryer.phase === 'frying') bar(this.g, FRYER.x, FRYER.y + 74, 100, 10, this.fryer.t / this.stats.fryerSec, COLORS.mustard);
    this.machine.setAlpha(this.fryer.phase === 'empty' ? 1 : 0.85);
  }
}
