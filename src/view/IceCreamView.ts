import Phaser from 'phaser';
import { iceScoops, type IceCream } from '../core/stations';
import { fit } from './art';
import { makeDraggable, type DropTarget } from './drag';
import { coneAt, ICE, MACHINE, sideItemW } from './layout';
import { createPointerOwner } from './pointerOwner';

/** Ice cream machine with one cone spot per owned unit. Tapping a waiting cone adds a scoop. */
export class IceCreamView {
  private cones: Phaser.GameObjects.Image[] = [];
  machine!: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, private ices: IceCream[], h: {
    onHoldStart: () => void; onHoldEnd: () => void; onConeTap: (i: number) => void;
    onConeDrop: (i: number, t: DropTarget) => boolean; targets: () => DropTarget[];
  }) {
    // the second cone upgrade swaps in a two-nozzle machine
    const machine = this.machine = fit(scene.add.image(ICE.x, ICE.y, ices.length > 1 ? 'icecream_machine_double' : 'icecream_machine'), MACHINE.w, MACHINE.h).setDepth(30);
    machine.setFlipX(true); // nozzles face right, like the soda machine, toward the cones
    machine.setInteractive({ useHandCursor: true });
    // Only the finger that started the hold can end it (a second thumb tapping elsewhere must not).
    const finger = createPointerOwner();
    const end = (p: Phaser.Input.Pointer): void => { if (finger.release(p.id)) h.onHoldEnd(); };
    machine.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!finger.claim(p.id)) return;
      h.onHoldStart();
      if (!ices.some((m) => m.holding)) finger.release(p.id);
    });
    machine.on('pointerout', end);
    scene.input.on('pointerup', end);
    const spots = coneAt(ices.length);
    const w = sideItemW(ices.length);
    ices.forEach((m, i) => {
      // cones share one canvas sized from the 1-scoop cone: more scoops rise above it
      const cone = fit(scene.add.image(spots[i].x, spots[i].y, 'cone_1'), w, 100).setDepth(33);
      cone.setInteractive({ useHandCursor: true });
      makeDraggable(scene, cone, {
        canDrag: () => m.cone > 0, targets: h.targets, onDrop: (t) => h.onConeDrop(i, t), onTap: () => h.onConeTap(i),
      });
      this.cones.push(cone);
    });
  }

  sync(): void {
    this.ices.forEach((m, i) => {
      const cone = this.cones[i];
      const n = m.holding ? iceScoops(m.holdT) : m.cone;
      cone.setVisible(n > 0);
      if (n > 0) {
        const key = `cone_${n}`;
        if (cone.texture.key !== key) cone.setTexture(key);
      }
      cone.setAlpha(m.holding ? 0.7 : 1);
    });
  }
}
