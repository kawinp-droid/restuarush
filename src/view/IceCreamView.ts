import Phaser from 'phaser';
import { iceScoops, type IceCream } from '../core/stations';
import { fit } from './art';
import { makeDraggable, type DropTarget } from './drag';
import { CONE, ICE } from './layout';
import { createPointerOwner } from './pointerOwner';

export class IceCreamView {
  private cone: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, private m: IceCream, h: {
    onHoldStart: () => void; onHoldEnd: () => void; onConeDrop: (t: DropTarget) => boolean; targets: () => DropTarget[];
  }) {
    const machine = fit(scene.add.image(ICE.x, ICE.y, 'icecream_machine'), 124, 136).setDepth(30);
    machine.setInteractive({ useHandCursor: true });
    // Only the finger that started the hold can end it (a second thumb tapping elsewhere must not).
    const finger = createPointerOwner();
    const end = (p: Phaser.Input.Pointer): void => { if (finger.release(p.id)) h.onHoldEnd(); };
    machine.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!finger.claim(p.id)) return;
      h.onHoldStart();
      if (!m.holding) finger.release(p.id);
    });
    machine.on('pointerout', end);
    scene.input.on('pointerup', end);
    // cones share one canvas sized from the 1-scoop cone: more scoops rise above it
    this.cone = fit(scene.add.image(CONE.x, CONE.y, 'cone_1'), 86, 100).setDepth(33);
    this.cone.setInteractive({ useHandCursor: true });
    makeDraggable(scene, this.cone, { canDrag: () => m.cone > 0, targets: h.targets, onDrop: h.onConeDrop });
  }

  sync(): void {
    const n = this.m.holding ? iceScoops(this.m.holdT) : this.m.cone;
    this.cone.setVisible(n > 0);
    if (n > 0) {
      const key = `cone_${n}`;
      if (this.cone.texture.key !== key) this.cone.setTexture(key);
    }
    this.cone.setAlpha(this.m.holding ? 0.7 : 1);
  }
}
