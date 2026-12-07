import Phaser from 'phaser';
import { type Carry, type HelperWork, type PickupFrom } from '../core/helpers';
import { fit } from './art';
import { itemIcon } from './items';
import { COUNTER_Y } from './layout';

/** Her pace back to her corner when idle, px per second. */
const HOME_SPEED = 260;
/** How long she stays turned to the customer, handing the dish over. */
const HAND_SEC = 0.45;

type Facing = 'front' | 'back' | 'left' | 'right';
const TEXTURE: Record<Facing, string> = {
  front: 'helper_server',
  back: 'helper_server_back',
  left: 'helper_server_left',
  right: 'helper_server_right',
};

/**
 * The server helper walking along the counter: to the station for a dish, then to the customer.
 * She faces the way she walks, turns her back to us to hand the dish over, and faces us when idle.
 */
export class ServerView {
  private body: Phaser.GameObjects.Image;
  private root: Phaser.GameObjects.Container;
  private dish: Phaser.GameObjects.Container | null = null;
  private carry: Carry | null = null;
  private startX: number;
  private homeX: number;
  private x: number;
  private stepT = 0;
  /** Time left turned to the customer after a hand-over. */
  private handT = 0;

  constructor(
    private scene: Phaser.Scene,
    private work: HelperWork,
    /** Where each station is along the counter. */
    private stationX: Record<PickupFrom, number>,
    /** Where each customer slot is. */
    private slotX: number[],
    homeX: number,
  ) {
    this.x = this.startX = this.homeX = homeX;
    this.body = fit(scene.add.image(0, 0, TEXTURE.front), 112, 168).setOrigin(0.5, 1);
    this.root = scene.add.container(homeX, COUNTER_Y + 40, [this.body]).setDepth(23);
  }

  /** Out of stamina: she fades a little and works on, slower; where to show the note. */
  tiredOut(): { x: number; y: number } {
    this.root.setAlpha(0.7);
    return { x: this.x, y: this.root.y - this.body.displayHeight - 20 };
  }

  private face(f: Facing): void {
    if (this.body.texture.key !== TEXTURE[f]) this.body.setTexture(TEXTURE[f]);
  }

  private dropDish(): void {
    this.dish?.destroy();
    this.dish = null;
  }

  sync(dt: number): void {
    const c = this.work.carry;
    if (c !== this.carry) {
      // a dish that was on its way has reached the customer: hand it over, still holding it a moment
      this.handT = this.carry && !c ? HAND_SEC : 0;
      if (!this.handT) this.dropDish();
      this.carry = c;
      this.startX = this.x;
      if (c) {
        // a new trip starts from wherever she stands; the dish shows once she reaches the station
        this.dropDish();
        this.dish = itemIcon(this.scene, c.item, 58).setVisible(false);
        this.root.add(this.dish.setPosition(0, -this.body.displayHeight - 18));
      }
    }
    const before = this.x;
    if (c) {
      const f = Math.min(1, c.t / this.work.walkSec);
      const station = this.stationX[c.from];
      const target = this.slotX[c.slot] ?? station;
      this.x = f < 0.5 ? Phaser.Math.Linear(this.startX, station, f * 2) : Phaser.Math.Linear(station, target, (f - 0.5) * 2);
      this.dish?.setVisible(f >= 0.5);
    } else if (this.handT > 0) {
      this.handT -= dt;
      if (this.handT <= 0) this.dropDish();
    } else if (Math.abs(this.x - this.homeX) > 1) {
      // nothing to carry: stroll back to her corner so she doesn't block the next customer
      const step = Math.min(Math.abs(this.homeX - this.x), HOME_SPEED * dt);
      this.x += Math.sign(this.homeX - this.x) * step;
    }
    const moved = this.x - before;
    const walking = Math.abs(moved) > 0.05;
    if (this.handT > 0) this.face('back');
    else if (walking) this.face(moved < 0 ? 'left' : 'right');
    else if (!c) this.face('front'); // a pause at a station keeps the last way she faced
    if (walking) this.stepT += dt;
    this.root.x = this.x;
    // a little bob while walking
    this.root.y = COUNTER_Y + 40 - (walking ? Math.abs(Math.sin(this.stepT * 12)) * 5 : 0);
  }
}
