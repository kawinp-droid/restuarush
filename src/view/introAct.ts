import type Phaser from 'phaser';
import type { IntroFrame } from './introTimeline';

/** What happens at the counter during a boss's entrance, under the camera, the bars and the name card of `BossIntro`. */
export interface IntroAct {
  /** Where the camera closes in. */
  focus: { x: number; y: number };
  /** Seconds he needs on top of the usual before the camera and the card come in. */
  lead?(short: boolean): number;
  update(f: IntroFrame, t: number, short: boolean): void;
  /** Over or skipped: the kitchen looks the way the round wants it. */
  end(): void;
}

/** A boss who comes by boat: he sails in from the left and rings spread where he moors. */
export class BoatAct implements IntroAct {
  focus: { x: number; y: number };
  private rings: Phaser.GameObjects.Graphics;

  /** `boat`: the boss as the round draws him; `waterY`: where the hull meets the water. */
  constructor(scene: Phaser.Scene, private o: { boat: { x: number }; x: number; w: number; waterY: number; left: number }) {
    this.focus = { x: o.x, y: o.waterY - 60 };
    this.rings = scene.add.graphics().setDepth(22);
  }

  update(f: IntroFrame, t: number, short: boolean): void {
    const { o } = this;
    const from = o.left - o.w / 2 - 20;
    o.boat.x = from + (o.x - from) * f.boat;
    const moor = short ? 0.7 : 1.4;
    this.rings.clear();
    for (const [x, late] of [[-0.3, 0], [0.3, 0.15], [0, 0.3]]) {
      const p = (t - moor - late) / 0.9;
      if (p <= 0 || p >= 1) continue;
      this.rings.lineStyle(5, 0xe8fbff, 0.8 * (1 - p)).strokeEllipse(o.x + x * o.w, o.waterY - 4, 40 + 150 * p, 8 + 16 * p);
    }
  }

  end(): void {
    this.o.boat.x = this.o.x;
    this.rings.destroy();
  }
}
