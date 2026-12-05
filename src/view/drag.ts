import Phaser from 'phaser';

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

/** Top-level objects only (not inside containers). The object always returns to its home position afterwards. */
export function makeDraggable(scene: Phaser.Scene, obj: DragObj, opts: DragOpts): void {
  let dragged = false;
  let homeX = obj.x;
  let homeY = obj.y;
  let homeDepth = obj.depth;
  scene.input.setDraggable(obj);
  obj.on('pointerdown', () => { dragged = false; });
  obj.on('pointerup', () => { if (!dragged) opts.onTap?.(); });
  obj.on('dragstart', () => {
    if (!opts.canDrag()) return;
    dragged = true;
    homeX = obj.x; homeY = obj.y; homeDepth = obj.depth;
    obj.setDepth(1000);
    scene.tweens.add({ targets: obj, scale: (obj.scale || 1) * 1.08, duration: 80 });
  });
  obj.on('drag', (_p: Phaser.Input.Pointer, x: number, y: number) => {
    if (!dragged) return;
    obj.setPosition(x, y);
  });
  obj.on('dragend', (p: Phaser.Input.Pointer) => {
    if (!dragged) return;
    obj.setDepth(homeDepth);
    scene.tweens.add({ targets: obj, scale: (obj.scale || 1) / 1.08, duration: 80 });
    const hit = opts.targets().find((t) => {
      const b = t.bounds();
      return b !== null && Phaser.Geom.Rectangle.Contains(new Phaser.Geom.Rectangle(b.x - PAD, b.y - PAD, b.width + PAD * 2, b.height + PAD * 2), p.worldX, p.worldY);
    });
    if (hit && opts.onDrop(hit)) {
      opts.afterDrop?.();
      obj.setPosition(homeX, homeY);
    } else {
      scene.tweens.add({ targets: obj, x: homeX, y: homeY, duration: 150, ease: 'Back.Out' });
    }
  });
}

export function shake(scene: Phaser.Scene, obj: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject): void {
  const x = obj.x;
  scene.tweens.add({ targets: obj, x: x + 8, duration: 40, yoyo: true, repeat: 2, onComplete: () => { obj.x = x; } });
}
