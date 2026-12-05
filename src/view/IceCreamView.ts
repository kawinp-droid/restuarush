import Phaser from 'phaser';
import { iceScoops, type IceCream } from '../core/stations';
import { makeDraggable, type DropTarget } from './drag';
import { CONE, ICE } from './layout';

export class IceCreamView {
  private cone: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, private m: IceCream, h: {
    onHoldStart: () => void; onHoldEnd: () => void; onConeDrop: (t: DropTarget) => boolean; targets: () => DropTarget[];
  }) {
    const machine = scene.add.image(ICE.x, ICE.y, 'icecream_machine').setDisplaySize(118, 128).setDepth(30);
    machine.setInteractive({ useHandCursor: true });
    machine.on('pointerdown', h.onHoldStart);
    machine.on('pointerup', h.onHoldEnd);
    machine.on('pointerout', h.onHoldEnd);
    scene.input.on('pointerup', h.onHoldEnd);
    this.cone = scene.add.image(CONE.x, CONE.y, 'cone_1').setDisplaySize(72, 94).setDepth(33);
    this.cone.setInteractive({ useHandCursor: true });
    makeDraggable(scene, this.cone, { canDrag: () => m.cone > 0, targets: h.targets, onDrop: h.onConeDrop });
  }

  sync(): void {
    const n = this.m.holding ? iceScoops(this.m.holdT) : this.m.cone;
    this.cone.setVisible(n > 0);
    if (n > 0) {
      const key = `cone_${n}`;
      if (this.cone.texture.key !== key) this.cone.setTexture(key).setDisplaySize(72, 94);
    }
    this.cone.setAlpha(this.m.holding ? 0.7 : 1);
  }
}
