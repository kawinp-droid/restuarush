import Phaser from 'phaser';
import { createPointerOwner } from './pointerOwner';

export interface DropTarget {
  id: string;
  bounds: () => Phaser.Geom.Rectangle | null;
}

export interface DragOpts {
  canDrag: () => boolean;
  targets: () => DropTarget[];
  /** Return true if the drop was used; false bounces the object back. */
  onDrop: (target: DropTarget) => boolean;
  onTap?: () => void;
  /** Called after a drop that was used, before the object snaps home. */
  afterDrop?: () => void;
}

const PAD = 24;

type DragObj = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform & Phaser.GameObjects.Components.Depth;

/** Top-level objects only (not inside containers). The object always returns to its home position afterwards.
 *  Home position is fixed at creation; only one finger at a time can tap or drag the object. */
export function makeDraggable(scene: Phaser.Scene, obj: DragObj, opts: DragOpts): void {
  let dragged = false;
  let animating = false;
  const homeX = obj.x;
  const homeY = obj.y;
  const homeDepth = obj.depth;
  let baseScale = obj.scale || 1;
  const finger = createPointerOwner();
  const settle = (): void => {
    scene.tweens.killTweensOf(obj);
    animating = false;
  };
  scene.input.setDraggable(obj);
  obj.on('pointerdown', (p: Phaser.Input.Pointer) => {
    if (!finger.claim(p.id)) return;
    dragged = false;
  });
  obj.on('pointerup', (p: Phaser.Input.Pointer) => {
    if (!finger.owns(p.id)) return;
    if (!dragged) {
      finger.release(p.id);
      opts.onTap?.();
    }
  });
  // Safety net: a finger lifted elsewhere without dragging must not keep the object claimed.
  scene.input.on('pointerup', (p: Phaser.Input.Pointer) => { if (!dragged) finger.release(p.id); });
  obj.on('dragstart', (p: Phaser.Input.Pointer) => {
    if (!finger.claim(p.id) || !opts.canDrag()) return;
    // A bounce or scale tween may still be running from the last drop: finish it at rest first.
    if (!animating) baseScale = obj.scale || 1;
    settle();
    obj.setPosition(homeX, homeY).setScale(baseScale);
    dragged = true;
    obj.setDepth(1000);
    animating = true;
    scene.tweens.add({ targets: obj, scale: baseScale * 1.08, duration: 80 });
  });
  obj.on('drag', (p: Phaser.Input.Pointer, x: number, y: number) => {
    if (!dragged || !finger.owns(p.id)) return;
    obj.setPosition(x, y);
  });
  obj.on('dragend', (p: Phaser.Input.Pointer) => {
    if (!finger.owns(p.id)) return;
    finger.release(p.id);
    if (!dragged) return;
    dragged = false;
    settle();
    obj.setDepth(homeDepth);
    const hit = opts.targets().find((t) => {
      const b = t.bounds();
      return b !== null && Phaser.Geom.Rectangle.Contains(new Phaser.Geom.Rectangle(b.x - PAD, b.y - PAD, b.width + PAD * 2, b.height + PAD * 2), p.worldX, p.worldY);
    });
    if (hit && opts.onDrop(hit)) {
      opts.afterDrop?.();
      obj.setPosition(homeX, homeY).setScale(baseScale);
    } else {
      animating = true;
      scene.tweens.add({
        targets: obj, x: homeX, y: homeY, scale: baseScale, duration: 150, ease: 'Back.Out',
        onComplete: () => { animating = false; },
      });
    }
  });
}

export function shake(scene: Phaser.Scene, obj: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject): void {
  const x = obj.x;
  scene.tweens.add({ targets: obj, x: x + 8, duration: 40, yoyo: true, repeat: 2, onComplete: () => { obj.x = x; } });
}
