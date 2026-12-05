import Phaser from 'phaser';
import { plateIsEmpty, type Plate } from '../core/assembly';
import type { Topping } from '../core/types';
import { fit } from './art';
import { makeDraggable, type DropTarget } from './drag';
import { burgerStack } from './items';
import { BUN_X, LETTUCE_X, ONION_X, PATTY_BOX_X, plateAt, plateSize, ROW_C_Y, TOMATO_X } from './layout';
import { COLORS, tile } from './ui';

export interface AssemblyHandlers {
  onTapPattyBox: () => void;
  onTapPart: (part: 'bun' | Topping) => void;
  /** Plate `i` tapped or picked up: it becomes the plate ingredients go to. */
  onSelectPlate: (i: number) => void;
  onPlateDrop: (i: number, t: DropTarget) => boolean;
  targets: () => DropTarget[];
}

/** Ingredient tiles and one or two burger plates. */
export class AssemblyView {
  readonly plates: Phaser.GameObjects.Container[] = [];
  private stacks: (Phaser.GameObjects.Container | null)[] = [];
  private keys: string[] = [];
  private rings: Phaser.GameObjects.Graphics[] = [];
  private size = plateSize(1);
  readonly tiles: Record<string, Phaser.GameObjects.Container> = {};

  constructor(private scene: Phaser.Scene, private getPlates: () => Plate[], private getActive: () => number, h: AssemblyHandlers) {
    const n = getPlates().length;
    const spots = plateAt(n);
    this.size = plateSize(n);
    const { w, h: ph } = this.size;
    for (let i = 0; i < n; i++) {
      const ring = scene.add.graphics();
      const plateImg = fit(scene.add.image(0, 14, 'plate'), w, ph);
      const c = scene.add.container(spots[i].x, spots[i].y, [ring, plateImg]).setSize(w, 200).setDepth(40);
      c.setInteractive(new Phaser.Geom.Rectangle(0, -60, w, 200), Phaser.Geom.Rectangle.Contains);
      c.on('pointerdown', () => h.onSelectPlate(i));
      makeDraggable(scene, c, {
        canDrag: () => !plateIsEmpty(getPlates()[i]), targets: h.targets, onDrop: (t) => h.onPlateDrop(i, t),
      });
      this.plates.push(c);
      this.rings.push(ring);
      this.stacks.push(null);
      this.keys.push('');
    }

    this.tiles.pattyBox = tile(scene, PATTY_BOX_X, ROW_C_Y, 'patty_box', h.onTapPattyBox).setDepth(30);
    this.tiles.bun = tile(scene, BUN_X, ROW_C_Y, 'bun_top', () => h.onTapPart('bun')).setDepth(30);
    this.tiles.lettuce = tile(scene, LETTUCE_X, ROW_C_Y, 'lettuce_layer', () => h.onTapPart('lettuce')).setDepth(30);
    this.tiles.tomato = tile(scene, TOMATO_X, ROW_C_Y, 'tomato_layer', () => h.onTapPart('tomato')).setDepth(30);
    this.tiles.onion = tile(scene, ONION_X, ROW_C_Y, 'onion_layer', () => h.onTapPart('onion')).setDepth(30);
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
      st.y = -6;
      this.plates[i].add(st);
      this.stacks[i] = st;
    });
  }
}
