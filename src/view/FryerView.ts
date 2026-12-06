import Phaser from 'phaser';
import type { Fryer } from '../core/stations';
import type { FryFood, KitchenStats } from '../core/types';
import { fit } from './art';
import { makeDraggable, makeSource, type DropTarget } from './drag';
import { CHICKEN_X, friedAt, fryerAt, fryerSize, POTATO_X, ROW_C_Y, TILE } from './layout';
import { bar, COLORS, text, tile } from './ui';

export interface FryerHandlers {
  /** Potatoes or chicken pulled from their tray and dropped on `t` (a fryer). */
  onRawDrop: (food: FryFood, t: DropTarget) => boolean;
  /** A tray was tapped instead of dragged. */
  onTileTap: (tile: Phaser.GameObjects.Container) => void;
  /** What fryer `i` fried, dropped on a customer or the trash. */
  onFriedDrop: (i: number, t: DropTarget) => boolean;
  fryerTargets: () => DropTarget[];
  targets: () => DropTarget[];
}

const FRIED: Record<FryFood, string> = { fries: 'fries', chicken: 'chicken_fried' };

/** One or two fryers. Raw food is dragged in from its tray; what is fried waits above its fryer. */
export class FryerView {
  private g: Phaser.GameObjects.Graphics;
  private machines: Phaser.GameObjects.Image[] = [];
  private fried: Phaser.GameObjects.Image[] = [];
  private counts: Phaser.GameObjects.Text[] = [];
  private spots = fryerAt(1);
  private size = fryerSize(1);
  readonly tiles: Record<string, Phaser.GameObjects.Container> = {};

  constructor(scene: Phaser.Scene, private fryers: Fryer[], private stats: KitchenStats, h: FryerHandlers) {
    this.g = scene.add.graphics().setDepth(32);
    this.spots = fryerAt(fryers.length);
    this.size = fryerSize(fryers.length);
    const tops = friedAt(fryers.length);
    fryers.forEach((f, i) => {
      const { x, y } = this.spots[i];
      this.machines.push(fit(scene.add.image(x, y, 'fryer'), this.size.w, this.size.h).setDepth(30));
      const out = fit(scene.add.image(tops[i].x, tops[i].y, 'fries'), this.size.food, this.size.food).setDepth(33);
      out.setInteractive({ useHandCursor: true });
      makeDraggable(scene, out, { canDrag: () => f.phase === 'ready', targets: h.targets, onDrop: (t) => h.onFriedDrop(i, t) });
      this.fried.push(out);
      const n = text(scene, tops[i].x + this.size.food * 0.42, tops[i].y - this.size.food * 0.4, '', 28, '#ffffff', true);
      this.counts.push(n.setDepth(34).setStroke('#2a1430', 6));
    });

    const source = (food: FryFood, x: number, key: string, ghost: string) => {
      const t = tile(scene, x, ROW_C_Y, key, () => undefined, TILE).setDepth(30);
      makeSource(scene, t, {
        ghost: (gx, gy) => fit(scene.add.image(gx, gy, ghost), 80, 80), targets: h.fryerTargets,
        onDrop: (tg) => h.onRawDrop(food, tg), onTap: () => h.onTileTap(t),
      });
      this.tiles[food] = t;
    };
    source('fries', POTATO_X, 'potato', 'tray_potato');
    source('chicken', CHICKEN_X, 'chicken_raw', 'chicken_raw');
  }

  /** Drop zone of fryer `i`: the fryer and the food spot above it. */
  fryerBounds(i: number): Phaser.Geom.Rectangle {
    const p = this.spots[i];
    const top = friedAt(this.fryers.length)[i].y - this.size.food / 2;
    return new Phaser.Geom.Rectangle(p.x - this.size.w / 2, top, this.size.w, p.y + this.size.h / 2 - top);
  }

  sync(): void {
    this.g.clear();
    this.fryers.forEach((f, i) => {
      const ready = f.phase === 'ready';
      const out = this.fried[i];
      if (out.texture.key !== FRIED[f.food]) fit(out.setTexture(FRIED[f.food]), this.size.food, this.size.food);
      out.setVisible(ready);
      this.counts[i].setVisible(ready && f.portions > 1).setText(`x${f.portions}`);
      const busy = f.phase === 'frying' && f.food === 'chicken';
      const key = busy ? 'fryer_chicken' : 'fryer';
      if (this.machines[i].texture.key !== key) fit(this.machines[i].setTexture(key), this.size.w, this.size.h);
      const { x, y } = this.spots[i];
      const sec = f.food === 'chicken' ? this.stats.chickenSec : this.stats.fryerSec;
      if (f.phase === 'frying') bar(this.g, x, y + this.size.h / 2 + 6, this.size.w - 24, 10, f.t / sec, COLORS.mustard);
    });
  }
}
