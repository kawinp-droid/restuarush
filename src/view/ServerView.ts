import Phaser from 'phaser';
import { SERVER_WALK_SEC, type Carry, type HelperWork, type PickupFrom } from '../core/helpers';
import { fit } from './art';
import { itemIcon } from './items';
import { COUNTER_Y } from './layout';

/** The server helper walking along the counter: to the station for a dish, then to the customer. */
export class ServerView {
  private body: Phaser.GameObjects.Image;
  private root: Phaser.GameObjects.Container;
  private dish: Phaser.GameObjects.Container | null = null;
  private carry: Carry | null = null;
  private startX: number;
  private x: number;
  private stepT = 0;

  constructor(
    private scene: Phaser.Scene,
    private work: HelperWork,
    /** Where each station is along the counter. */
    private stationX: Record<PickupFrom, number>,
    /** Where each customer slot is. */
    private slotX: number[],
    homeX: number,
  ) {
    this.x = this.startX = homeX;
    this.body = fit(scene.add.image(0, 0, 'helper_server'), 92, 132).setOrigin(0.5, 1);
    this.root = scene.add.container(homeX, COUNTER_Y + 40, [this.body]).setDepth(23);
  }

  sync(dt: number): void {
    const c = this.work.carry;
    if (c !== this.carry) {
      // a new trip starts from wherever she stands; the dish shows once she reaches the station
      this.carry = c;
      this.startX = this.x;
      this.dish?.destroy();
      this.dish = c ? itemIcon(this.scene, c.item, 46).setVisible(false) : null;
      if (this.dish) this.root.add(this.dish.setPosition(0, -this.body.displayHeight - 18));
    }
    if (c) {
      const f = Math.min(1, c.t / SERVER_WALK_SEC);
      const station = this.stationX[c.from];
      const target = this.slotX[c.slot] ?? station;
      this.x = f < 0.5 ? Phaser.Math.Linear(this.startX, station, f * 2) : Phaser.Math.Linear(station, target, (f - 0.5) * 2);
      this.dish?.setVisible(f >= 0.5);
      this.stepT += dt;
      this.body.setFlipX(f < 0.5 ? station < this.startX : target < station);
    }
    this.root.x = this.x;
    // a little bob while walking
    this.root.y = COUNTER_Y + 40 - (c ? Math.abs(Math.sin(this.stepT * 12)) * 5 : 0);
  }
}
