import Phaser from 'phaser';
import { plateIsEmpty, type Plate } from '../core/assembly';
import type { Topping } from '../core/types';
import { makeDraggable, type DropTarget } from './drag';
import { fit } from './art';
import { burgerStack } from './items';
import { BUN_X, LETTUCE_X, ONION_X, PATTY_BOX_X, PLATE, ROW_C_Y, TOMATO_X } from './layout';
import { tile } from './ui';

export interface AssemblyHandlers {
  onTapPattyBox: () => void;
  onTapPart: (part: 'bun' | Topping) => void;
  onPlateDrop: (t: DropTarget) => boolean;
  targets: () => DropTarget[];
}

export class AssemblyView {
  readonly plateC: Phaser.GameObjects.Container;
  private stack: Phaser.GameObjects.Container | null = null;
  private key = '';
  readonly tiles: Record<string, Phaser.GameObjects.Container> = {};

  constructor(private scene: Phaser.Scene, private getPlate: () => Plate, h: AssemblyHandlers) {
    const plateImg = fit(scene.add.image(0, 14, 'plate'), 240, 92);
    this.plateC = scene.add.container(PLATE.x, PLATE.y, [plateImg]).setSize(240, 200).setDepth(40);
    this.plateC.setInteractive(new Phaser.Geom.Rectangle(0, -60, 240, 200), Phaser.Geom.Rectangle.Contains);
    makeDraggable(scene, this.plateC, { canDrag: () => !plateIsEmpty(getPlate()), targets: h.targets, onDrop: h.onPlateDrop });

    this.tiles.pattyBox = tile(scene, PATTY_BOX_X, ROW_C_Y, 'patty_box', h.onTapPattyBox).setDepth(30);
    this.tiles.bun = tile(scene, BUN_X, ROW_C_Y, 'bun_top', () => h.onTapPart('bun')).setDepth(30);
    this.tiles.lettuce = tile(scene, LETTUCE_X, ROW_C_Y, 'lettuce_layer', () => h.onTapPart('lettuce')).setDepth(30);
    this.tiles.tomato = tile(scene, TOMATO_X, ROW_C_Y, 'tomato_layer', () => h.onTapPart('tomato')).setDepth(30);
    this.tiles.onion = tile(scene, ONION_X, ROW_C_Y, 'onion_layer', () => h.onTapPart('onion')).setDepth(30);
  }

  sync(): void {
    const p = this.getPlate();
    const key = `${p.bun}|${p.patty}|${[...p.toppings].sort().join()}`;
    if (key === this.key) return;
    this.key = key;
    this.stack?.destroy();
    this.stack = burgerStack(this.scene, 136, p);
    this.stack.y = -6;
    this.plateC.add(this.stack);
  }
}
