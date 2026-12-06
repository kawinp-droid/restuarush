import Phaser from 'phaser';
import { plateIsEmpty, type Plate } from '../core/assembly';
import type { Topping } from '../core/types';
import { fit } from './art';
import { makeDraggable, makeSource, type DropTarget } from './drag';
import { burgerStack } from './items';
import { BUN_X, LETTUCE_X, ONION_X, PATTY_BOX_X, plateAt, plateSize, ROW_C_Y, TILE, TOMATO_X } from './layout';
import { COLORS, tile } from './ui';

export interface AssemblyHandlers {
  /** A raw patty pulled from the box and dropped on `t` (a grill spot). */
  onPattyDrop: (t: DropTarget) => boolean;
  /** An ingredient pulled from its tile and dropped on `t` (a plate). */
  onPartDrop: (part: 'bun' | Topping, t: DropTarget) => boolean;
  /** A tile was tapped instead of dragged. */
  onTileTap: (tile: Phaser.GameObjects.Container) => void;
  /** Plate `i` tapped: it becomes the plate a tapped grilled patty goes to. */
  onSelectPlate: (i: number) => void;
  /** The burger on plate `i` (not the plate) dropped on a customer or the trash. */
  onPlateDrop: (i: number, t: DropTarget) => boolean;
  targets: () => DropTarget[];
  plateTargets: () => DropTarget[];
  grillTargets: () => DropTarget[];
}

/** Ingredient tiles and one to four plates. Plates stay put; only the burger on them is dragged. */
export class AssemblyView {
  readonly plates: Phaser.GameObjects.Container[] = [];
  /** The burger on each plate: the part that is dragged to a customer. */
  readonly foods: Phaser.GameObjects.Container[] = [];
  private stacks: (Phaser.GameObjects.Container | null)[] = [];
  private keys: string[] = [];
  private rings: Phaser.GameObjects.Graphics[] = [];
  private spots = plateAt(1);
  private size = plateSize(1);
  readonly tiles: Record<string, Phaser.GameObjects.Container> = {};

  constructor(private scene: Phaser.Scene, private getPlates: () => Plate[], private getActive: () => number, h: AssemblyHandlers) {
    const n = getPlates().length;
    this.spots = plateAt(n);
    this.size = plateSize(n);
    const { w, h: ph, up, down } = this.size;
    for (let i = 0; i < n; i++) {
      const ring = scene.add.graphics();
      const plateImg = fit(scene.add.image(0, 14, 'plate'), w, ph);
      const c = scene.add.container(this.spots[i].x, this.spots[i].y, [ring, plateImg]).setSize(w, Math.min(120, up + down)).setDepth(40);
      c.setInteractive();
      c.on('pointerdown', () => h.onSelectPlate(i));
      // a front-row burger overlaps the back row, so lower plates draw on top
      const food = scene.add.container(this.spots[i].x, this.spots[i].y).setSize(w, up + down).setDepth(41 + this.spots[i].y / 1000);
      food.setInteractive();
      makeDraggable(scene, food, {
        canDrag: () => !plateIsEmpty(getPlates()[i]), targets: h.targets, onDrop: (t) => h.onPlateDrop(i, t), onTap: () => h.onSelectPlate(i),
      });
      this.plates.push(c);
      this.foods.push(food);
      this.rings.push(ring);
      this.stacks.push(null);
      this.keys.push('');
    }

    const source = (name: string, x: number, key: string, ghost: { key: string; w: number; h: number }, onDrop: (t: DropTarget) => boolean, targets: () => DropTarget[]) => {
      const t = tile(scene, x, ROW_C_Y, key, () => undefined, TILE).setDepth(30);
      makeSource(scene, t, {
        ghost: (gx, gy) => fit(scene.add.image(gx, gy, ghost.key), ghost.w, ghost.h),
        targets, onDrop, onTap: () => h.onTileTap(t),
      });
      this.tiles[name] = t;
    };
    source('pattyBox', PATTY_BOX_X, 'patty_box', { key: 'patty_raw', w: 92, h: 48 }, h.onPattyDrop, h.grillTargets);
    const layer = { w: 120, h: 56 };
    source('bun', BUN_X, 'bun_top', { key: 'bun_top', ...layer }, (t) => h.onPartDrop('bun', t), h.plateTargets);
    source('lettuce', LETTUCE_X, 'lettuce_layer', { key: 'lettuce_layer', ...layer }, (t) => h.onPartDrop('lettuce', t), h.plateTargets);
    source('tomato', TOMATO_X, 'tomato_layer', { key: 'tomato_layer', ...layer }, (t) => h.onPartDrop('tomato', t), h.plateTargets);
    source('onion', ONION_X, 'onion_layer', { key: 'onion_layer', ...layer }, (t) => h.onPartDrop('onion', t), h.plateTargets);
  }

  /** Where ingredients can be dropped onto plate `i`. */
  plateBounds(i: number): Phaser.Geom.Rectangle {
    const p = this.spots[i];
    return new Phaser.Geom.Rectangle(p.x - this.size.w / 2, p.y - this.size.up, this.size.w, this.size.up + this.size.down);
  }

  sync(): void {
    const plates = this.getPlates();
    const active = this.getActive();
    plates.forEach((p, i) => {
      const ring = this.rings[i];
      ring.clear();
      if (plates.length > 1 && i === active) {
        ring.lineStyle(5, COLORS.lettuce, 1).strokeEllipse(0, 14, this.size.w + 14, this.size.h + 26);
      }
      const key = `${p.bun}|${p.patty}|${[...p.toppings].sort().join()}`;
      if (key === this.keys[i]) return;
      this.keys[i] = key;
      this.stacks[i]?.destroy();
      const st = burgerStack(this.scene, this.size.burger, p);
      st.y = this.size.burgerY;
      this.foods[i].add(st);
      this.stacks[i] = st;
    });
  }
}
