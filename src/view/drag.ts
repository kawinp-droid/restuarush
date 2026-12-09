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
    const hit = targetAt(opts.targets(), p.worldX, p.worldY);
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

export interface SourceOpts {
  /** The picture that follows the finger while dragging (created at the given point). */
  ghost: (x: number, y: number) => Phaser.GameObjects.Image;
  targets: () => DropTarget[];
  /** Return true if the drop was used. */
  onDrop: (target: DropTarget) => boolean;
  canDrag?: () => boolean;
  /** A tap without dragging. */
  onTap?: () => void;
  /** A drag shorter than this (px) that lands on no target counts as a tap (a wobbly finger). */
  tapSlop?: number;
}

/** Drop target under a point: the nearest one whose (padded) box contains it. */
export function targetAt(targets: DropTarget[], x: number, y: number): DropTarget | undefined {
  let best: DropTarget | undefined;
  let bestD = Infinity;
  for (const t of targets) {
    const b = t.bounds();
    if (!b || !Phaser.Geom.Rectangle.Contains(new Phaser.Geom.Rectangle(b.x - PAD, b.y - PAD, b.width + PAD * 2, b.height + PAD * 2), x, y)) continue;
    const d = Phaser.Math.Distance.Between(x, y, b.centerX, b.centerY);
    if (d < bestD) { bestD = d; best = t; }
  }
  return best;
}

/**
 * An ingredient source (a tile, the patty box): it stays put; dragging pulls a copy of the
 * ingredient out under the finger, to drop on a plate, the grill or the pizza board.
 */
export function makeSource(scene: Phaser.Scene, obj: DragObj, opts: SourceOpts): void {
  let ghost: Phaser.GameObjects.Image | null = null;
  let dragged = false;
  // one press makes at most one tap, however its events arrive
  let tapped = false;
  const tap = (): void => {
    if (tapped) return;
    tapped = true;
    opts.onTap?.();
  };
  const finger = createPointerOwner();
  // the copy rides a little above the finger so the finger does not hide it
  const LIFT = 34;
  scene.input.setDraggable(obj);
  obj.on('pointerdown', (p: Phaser.Input.Pointer) => {
    if (!finger.claim(p.id)) return;
    dragged = false;
    tapped = false;
  });
  obj.on('pointerup', (p: Phaser.Input.Pointer) => {
    if (!finger.owns(p.id) || dragged) return;
    finger.release(p.id);
    tap();
  });
  scene.input.on('pointerup', (p: Phaser.Input.Pointer) => { if (!dragged) finger.release(p.id); });
  obj.on('dragstart', (p: Phaser.Input.Pointer) => {
    if (!finger.claim(p.id) || (opts.canDrag && !opts.canDrag())) return;
    dragged = true;
    ghost?.destroy();
    ghost = opts.ghost(p.worldX, p.worldY - LIFT).setDepth(1000).setAlpha(0.95);
    const s = ghost.scale;
    ghost.setScale(s * 0.6);
    scene.tweens.add({ targets: ghost, scale: s * 1.05, duration: 90, ease: 'Back.Out' });
  });
  obj.on('drag', (p: Phaser.Input.Pointer) => {
    if (!dragged || !finger.owns(p.id) || !ghost) return;
    ghost.setPosition(p.worldX, p.worldY - LIFT);
  });
  obj.on('dragend', (p: Phaser.Input.Pointer) => {
    if (!finger.owns(p.id)) return;
    finger.release(p.id);
    if (!dragged) {
      // a wobble on something that cannot be dragged now (an empty machine) is still a tap
      if (opts.tapSlop && p.getDistance() < opts.tapSlop) tap();
      return;
    }
    dragged = false;
    const g = ghost;
    ghost = null;
    if (!g) return;
    const hit = targetAt(opts.targets(), p.worldX, p.worldY - LIFT / 2);
    scene.tweens.killTweensOf(g);
    if (!hit && opts.tapSlop && p.getDistance() < opts.tapSlop) {
      g.destroy();
      tap();
      return;
    }
    if (hit && opts.onDrop(hit)) {
      // dropped in: the real item appears there, the copy just pops away
      scene.tweens.add({ targets: g, scale: g.scale * 0.6, alpha: 0, duration: 120, onComplete: () => g.destroy() });
    } else {
      scene.tweens.add({ targets: g, x: obj.x, y: obj.y, scale: g.scale * 0.5, alpha: 0, duration: 200, ease: 'Quad.In', onComplete: () => g.destroy() });
    }
  });
}
