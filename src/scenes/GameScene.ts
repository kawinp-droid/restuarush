import Phaser from 'phaser';
import { createPizzaPrep, createPlate, plateAdd, plateToItem, prepAddBase, prepAddTopping } from '../core/assembly';
import { MENU_UNLOCK } from '../core/config';
import { createRound, serve, tick, type RoundEvent, type RoundState } from '../core/round';
import {
  fryerStart, fryerTakePortion, grillFlip, grillPlace, grillTake, grillTrash, iceHoldEnd, iceHoldStart, iceTake,
  ovenInsert, ovenTake, ovenTrash, sodaStart, sodaTake,
} from '../core/stations';
import type { MenuId, OrderItem, PizzaTopping, Topping } from '../core/types';
import { kitchenStats } from '../core/upgrades';
import { getSave, updateSave } from '../saveStore';
import { recordRound } from '../core/save';
import { sfx, unlockAudio } from '../audio';
import { AssemblyView } from '../view/AssemblyView';
import { CustomerView } from '../view/CustomerView';
import { shake, type DropTarget } from '../view/drag';
import { FryerView } from '../view/FryerView';
import { GrillView } from '../view/GrillView';
import { IceCreamView } from '../view/IceCreamView';
import { OvenView } from '../view/OvenView';
import { SodaView } from '../view/SodaView';
import { COUNTER_Y, customerXs, H, HUD_H, KITCHEN_Y, OVEN, TRASH, W } from '../view/layout';
import { burst, button, COLORS, panel, shade, text, tile, TXT } from '../view/ui';

export interface GameData { level: number }

export class GameScene extends Phaser.Scene {
  private level = 1;
  private s!: RoundState;
  private customers: (CustomerView | null)[] = [];
  private xs: number[] = [];
  private grillV!: GrillView;
  private fryerV!: FryerView;
  private asmV!: AssemblyView;
  private sodaV!: SodaView;
  private iceV!: IceCreamView;
  private ovenV!: OvenView;
  private trash!: Phaser.GameObjects.Container;
  private timeText!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private finished = false;
  private paused = false;
  private pauseLayer: Phaser.GameObjects.Container | null = null;
  private lastSec = -1;
  private lastCombo = 0;

  constructor() {
    super('Game');
  }

  init(data: GameData): void {
    this.level = data.level ?? 1;
    this.finished = false;
    this.paused = false;
    this.pauseLayer = null;
    this.customers = [];
    this.lastSec = -1;
    this.lastCombo = 0;
  }

  protected stats() {
    return kitchenStats(getSave().upgrades);
  }

  create(): void {
    this.input.dragDistanceThreshold = 8;
    const stats = this.stats();
    this.s = createRound(this.level, stats, (Date.now() ^ (this.level * 7919)) >>> 0);
    this.xs = customerXs(stats.customerSlots);
    this.customers = this.s.slots.map(() => null);
    this.drawBackground();
    this.drawHud();

    const targets = () => this.dropTargets();
    this.grillV = new GrillView(this, this.s.grill, stats, {
      targets,
      onTapSlot: (i) => this.tapGrill(i),
      onBurntDrop: (i, t) => {
        if (t.id !== 'trash' || !grillTrash(this.s.grill, i)) return false;
        sfx('trash');
        return true;
      },
    });
    this.fryerV = new FryerView(this, this.s.fryer, stats, {
      targets,
      onTapFryer: () => {
        if (this.s.spec.menu.includes('fries') && fryerStart(this.s.fryer, stats)) sfx('sizzle');
      },
      onFriesDrop: (t) => this.dropServe(t, { kind: 'fries' }, () => fryerTakePortion(this.s.fryer)),
    });
    this.asmV = new AssemblyView(this, () => this.s.plate, {
      targets,
      onTapPattyBox: () => {
        if (grillPlace(this.s.grill) >= 0) sfx('sizzle');
        else { sfx('reject'); shake(this, this.asmV.tiles.pattyBox); }
      },
      onTapPart: (part: 'bun' | Topping) => {
        if (plateAdd(this.s.plate, part)) sfx('tap');
        else { sfx('reject'); shake(this, this.asmV.tiles[part]); }
      },
      onPlateDrop: (t) => {
        if (t.id === 'trash') { this.s.plate = createPlate(); sfx('trash'); return true; }
        const item = plateToItem(this.s.plate);
        if (!item) { this.rejectAt(t); return false; }
        return this.dropServe(t, item, () => { this.s.plate = createPlate(); });
      },
    });
    this.trash = tile(this, TRASH.x, TRASH.y, 'trash', () => undefined, 104, 0.7, 0xdfe7ea).setDepth(30);

    const has = (m: MenuId) => this.s.spec.menu.includes(m);
    this.sodaV = new SodaView(this, this.s.soda, stats, {
      targets,
      onTap: () => { if (has('soda') && sodaStart(this.s.soda)) sfx('tap'); },
      onCupDrop: (t) => this.dropServe(t, { kind: 'soda' }, () => sodaTake(this.s.soda)),
    });
    this.iceV = new IceCreamView(this, this.s.icecream, {
      targets,
      onHoldStart: () => { if (has('icecream') && iceHoldStart(this.s.icecream)) sfx('tap'); },
      onHoldEnd: () => {
        if (!this.s.icecream.holding) return;
        iceHoldEnd(this.s.icecream);
        sfx('ready');
      },
      onConeDrop: (t) => {
        const cone = this.s.icecream.cone;
        if (cone === 0) return false;
        return this.dropServe(t, { kind: 'icecream', scoops: cone }, () => iceTake(this.s.icecream));
      },
    });
    this.ovenV = new OvenView(this, () => this.s.pizzaPrep, this.s.oven, stats, {
      targets,
      onTapDough: () => {
        if (!has('pizza')) return;
        if (prepAddBase(this.s.pizzaPrep)) sfx('tap');
        else { sfx('reject'); shake(this, this.ovenV.tiles.dough); }
      },
      onTapTopping: (tp: PizzaTopping) => {
        if (!has('pizza')) return;
        if (prepAddTopping(this.s.pizzaPrep, tp)) sfx('tap');
        else { sfx('reject'); shake(this, this.ovenV.tiles[tp]); }
      },
      onPrepDrop: (t) => {
        if (t.id === 'trash') { this.s.pizzaPrep = createPizzaPrep(); sfx('trash'); return true; }
        if (t.id === 'oven' && ovenInsert(this.s.oven, this.s.pizzaPrep)) { sfx('sizzle'); return true; }
        if (t.id.startsWith('c')) this.rejectAt(t);
        else sfx('reject');
        return false;
      },
      onPizzaDrop: (t) => {
        if (t.id === 'trash') {
          if (!ovenTrash(this.s.oven)) return false;
          sfx('trash');
          return true;
        }
        if (this.s.oven.phase !== 'done') { this.rejectAt(t); return false; }
        return this.dropServe(t, { kind: 'pizza', topping: this.s.oven.topping }, () => ovenTake(this.s.oven));
      },
    });

    this.lockStations();
    this.syncAll();
    this.maybeIntro();
  }

  /** Before the first try of a level that introduces a menu item, explain it. */
  private maybeIntro(): void {
    if ((getSave().stars[this.level] ?? 0) > 0) return;
    const intro = INTROS.find((i) => i.level === this.level);
    if (!intro) return;
    this.paused = true;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.55).fillRect(0, 0, W, H);
    bg.setInteractive(new Phaser.Geom.Rectangle(0, 0, W, H), Phaser.Geom.Rectangle.Contains);
    const card = panel(this, W / 2, 640, 600, 520);
    const title = text(this, W / 2, 450, intro.title, 50, '#ff7eb6', true);
    const img = this.add.image(W / 2, 570, intro.icon);
    img.setScale(150 / Math.max(img.width, img.height));
    const body = text(this, W / 2, 710, intro.body, 30, TXT.soft).setAlign('center').setWordWrapWidth(520);
    const go = button(this, W / 2, 830, 'เริ่มเลย!', () => {
      layer.destroy();
      this.paused = false;
    }, { w: 300, h: 90, fill: COLORS.lettuce });
    const layer = this.add.container(0, 0, [bg, card, title, img, body, go]).setDepth(200);
  }

  private drawBackground(): void {
    this.add.image(0, 0, 'bg_wall').setOrigin(0).setDisplaySize(W, COUNTER_Y).setDepth(0);
    // counter is drawn above customers so their bodies tuck behind it
    this.add.image(0, COUNTER_Y, 'counter').setOrigin(0).setDisplaySize(W, KITCHEN_Y - COUNTER_Y + 10).setDepth(20);
    this.add.image(0, KITCHEN_Y + 8, 'bg_kitchen').setOrigin(0).setDisplaySize(W, H - KITCHEN_Y - 8).setDepth(1);
  }

  private drawHud(): void {
    const g = this.add.graphics().setDepth(50);
    g.fillStyle(COLORS.nightDeep, 0.92).fillRect(0, 0, W, HUD_H);
    g.fillStyle(COLORS.ink, 1).fillRect(0, HUD_H - 2, W, 6);
    g.fillStyle(COLORS.tomato, 1).fillRect(0, HUD_H - 2, W, 3);
    // timer capsule
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(W / 2 - 92, 10, 184, 58, 29);
    g.fillStyle(COLORS.panel, 1).fillRoundedRect(W / 2 - 88, 13, 176, 52, 26);
    // coin capsule
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(W - 190, 18, 172, 54, 27);
    g.fillStyle(COLORS.panel, 1).fillRoundedRect(W - 187, 21, 166, 48, 24);
    const pauseBtn = this.add.container(46, HUD_H / 2).setDepth(51).setSize(84, 84);
    const pg = this.add.graphics();
    pg.fillStyle(COLORS.ink, 1).fillRoundedRect(-32, -32, 64, 68, 18);
    pg.fillStyle(shade(COLORS.indigo, 0.6), 1).fillRoundedRect(-29, -26, 58, 58, 15);
    pg.fillStyle(COLORS.indigo, 1).fillRoundedRect(-29, -29, 58, 56, 15);
    pg.fillStyle(0xffffff, 1).fillRoundedRect(-11, -14, 8, 26, 3).fillRoundedRect(3, -14, 8, 26, 3);
    pauseBtn.add(pg);
    pauseBtn.setInteractive({ useHandCursor: true }).on('pointerup', () => this.pause('หยุดชั่วคราว'));
    text(this, 150, HUD_H / 2 - 2, `ด่าน ${this.level}`, 34, TXT.main, true).setDepth(51);
    this.timeText = text(this, W / 2, 36, '', 40, '#ffffff', true).setDepth(51);
    text(this, W / 2, 78, `เป้า ${this.s.spec.targetCoins}`, 20, TXT.soft).setDepth(51);
    this.add.image(W - 160, HUD_H / 2, 'coin').setDisplaySize(46, 46).setDepth(51);
    this.coinText = text(this, W - 90, HUD_H / 2, '0', 34, TXT.gold, true).setDepth(51);
    this.comboText = text(this, W / 2, HUD_H + 34, '', 32, TXT.gold, true).setDepth(51);
  }

  /** Stations whose menu item is not unlocked yet are dimmed and do nothing. */
  private lockStations(): void {
    const has = (m: MenuId) => this.s.spec.menu.includes(m);
    if (!has('fries')) this.lockedOverlay(370, 652, 140, 224, MENU_UNLOCK.fries);
    if (!has('soda')) this.lockedOverlay(515, 652, 136, 224, MENU_UNLOCK.soda);
    if (!has('icecream')) this.lockedOverlay(648, 652, 126, 224, MENU_UNLOCK.icecream);
    if (!has('pizza')) {
      this.lockedOverlay(540, 892, 344, 168, MENU_UNLOCK.pizza);
      this.lockedOverlay(540, 1195, 352, 124, MENU_UNLOCK.pizza, false);
    }
  }

  private lockedOverlay(x: number, y: number, w: number, h: number, level: number, label = true): void {
    const g = this.add.graphics().setDepth(60);
    g.fillStyle(COLORS.nightDeep, 0.78).fillRoundedRect(x - w / 2, y - h / 2, w, h, 18);
    g.lineStyle(2, COLORS.lavender, 0.5).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 18);
    if (label) {
      this.add.image(x, y - 26, 'lock').setDisplaySize(52, 52).setDepth(61);
      text(this, x, y + 34, `ปลดล็อก\nด่าน ${level}`, 24, '#ffffff', true).setDepth(61).setAlign('center');
    } else {
      this.add.image(x, y, 'lock').setDisplaySize(44, 44).setDepth(61);
    }
    // Swallows taps so locked stations do nothing.
    this.add.zone(x, y, w, h).setInteractive().setDepth(62);
  }

  private dropTargets(): DropTarget[] {
    const t: DropTarget[] = this.customers.map((c, i) => ({
      id: `c${i}`,
      bounds: () => (c && this.s.slots[i] ? c.bounds() : null),
    }));
    t.push({ id: 'trash', bounds: () => this.trash.getBounds() });
    t.push({ id: 'oven', bounds: () => new Phaser.Geom.Rectangle(OVEN.x - 80, OVEN.y - 60, 160, 120) });
    return t;
  }

  private rejectAt(t: DropTarget): void {
    sfx('reject');
    if (t.id.startsWith('c')) this.customers[Number(t.id.slice(1))]?.reject();
  }

  /** Serve `item` to the customer target; run `consume` if it was taken. */
  private dropServe(t: DropTarget, item: OrderItem, consume: () => void): boolean {
    if (t.id === 'trash') {
      consume();
      sfx('trash');
      return true;
    }
    if (!t.id.startsWith('c')) return false;
    const slot = Number(t.id.slice(1));
    const r = serve(this.s, slot, item);
    if (r.result === 'rejected') {
      this.rejectAt(t);
      return false;
    }
    consume();
    sfx('serve');
    burst(this, this.xs[slot], 330, 8);
    this.handle(r.events);
    return true;
  }

  private tapGrill(i: number): void {
    const slot = this.s.grill.slots[i];
    if (!slot) return;
    if (slot.phase === 'needFlip') {
      grillFlip(this.s.grill, i);
      sfx('flip');
    } else if (slot.phase === 'done') {
      if (this.s.plate.patty) {
        sfx('reject');
        shake(this, this.asmV.plateC);
        return;
      }
      grillTake(this.s.grill, i);
      plateAdd(this.s.plate, 'patty');
      sfx('tap');
    }
  }

  /** Freezes the round and shows an overlay; used by the pause button and when the app is backgrounded. */
  pause(title: string): void {
    if (this.finished || this.paused) return;
    this.paused = true;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.55).fillRect(0, 0, W, H);
    bg.setInteractive(new Phaser.Geom.Rectangle(0, 0, W, H), Phaser.Geom.Rectangle.Contains);
    const t = text(this, W / 2, 470, title, 64, '#ffffff', true).setStroke('#2a1430', 10);
    const resume = button(this, W / 2, 640, 'เล่นต่อ', () => this.resume(), { w: 380, h: 110, fill: COLORS.lettuce });
    const quit = button(this, W / 2, 790, 'ออกจากด่าน', () => this.scene.start('LevelMap'), { w: 380, fill: 0xffffff });
    const note = text(this, W / 2, 880, 'ออกกลางด่าน รอบนี้จะไม่ถูกบันทึก', 26, '#ffffff');
    this.pauseLayer = this.add.container(0, 0, [bg, t, resume, quit, note]).setDepth(200);
  }

  private resume(): void {
    unlockAudio();
    this.pauseLayer?.destroy();
    this.pauseLayer = null;
    this.paused = false;
  }

  update(_t: number, deltaMs: number): void {
    if (this.finished || this.paused) return;
    this.handle(tick(this.s, deltaMs / 1000));
    this.syncAll();
  }

  private handle(events: RoundEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'arrive':
          this.customers[e.slot]?.root.destroy();
          this.customers[e.slot] = new CustomerView(this, this.xs[e.slot], e.customer);
          break;
        case 'leave':
          this.customers[e.slot]?.leaveAngry();
          this.customers[e.slot] = null;
          sfx('angry');
          break;
        case 'paid': {
          const v = this.customers[e.slot];
          v?.leaveHappy();
          this.customers[e.slot] = null;
          burst(this, this.xs[e.slot], 300, 22);
          this.coinFly(this.xs[e.slot], 260, e.coins);
          break;
        }
        case 'end':
          this.finish(e.coins, e.stars);
          break;
      }
    }
  }

  private coinFly(x: number, y: number, coins: number): void {
    sfx('coin');
    const t = text(this, x, y, `+${coins}`, 44, '#ffd23f', true).setStroke('#2a1430', 8).setDepth(70);
    this.tweens.add({ targets: t, y: y - 60, duration: 500, ease: 'Cubic.Out' });
    this.tweens.add({ targets: t, x: W - 80, y: HUD_H / 2, scale: 0.5, alpha: 0.2, delay: 550, duration: 400, onComplete: () => t.destroy() });
    this.time.delayedCall(900, () => this.pop(this.coinText, 1.3));
  }

  private finish(coins: number, stars: 0 | 1 | 2 | 3): void {
    this.finished = true;
    // Save right away: the app may be closed or evicted while the banner shows.
    updateSave((sv) => recordRound(sv, this.level, coins, stars));
    this.syncAll();
    sfx(stars > 0 ? 'win' : 'lose');
    const g = this.add.graphics().setDepth(90);
    g.fillStyle(0x000000, 0.45).fillRect(0, 0, W, H);
    const t = text(this, W / 2, H / 2, 'หมดเวลา!', 96, '#ffffff', true).setStroke('#2a1430', 12).setDepth(91).setScale(0.3);
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.Out' });
    this.input.enabled = false;
    this.time.delayedCall(1300, () => {
      this.input.enabled = true;
      this.scene.start('Result', { level: this.level, coins, stars });
    });
  }

  /** Scale pop that always settles back at 1 (safe to repeat quickly). */
  private pop(t: Phaser.GameObjects.Text, to: number): void {
    this.tweens.killTweensOf(t);
    t.setScale(1);
    this.tweens.add({ targets: t, scale: to, duration: 110, yoyo: true, ease: 'Quad.Out', onComplete: () => t.setScale(1) });
  }

  private syncAll(): void {
    const sec = Math.ceil(this.s.timeLeft);
    this.timeText.setText(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
    this.timeText.setColor(sec <= 10 ? TXT.gold : '#ffffff');
    if (sec !== this.lastSec) {
      if (sec <= 10 && sec > 0 && this.lastSec !== -1) this.pop(this.timeText, 1.25);
      this.lastSec = sec;
    }
    this.coinText.setText(String(this.s.coins));
    this.comboText.setText(this.s.combo >= 2 ? `คอมโบ x${this.s.combo}` : '');
    if (this.s.combo !== this.lastCombo) {
      if (this.s.combo >= 2) this.pop(this.comboText, 1.45);
      this.lastCombo = this.s.combo;
    }
    this.customers.forEach((c) => c?.sync());
    this.grillV.sync();
    this.fryerV.sync();
    this.asmV.sync();
    this.sodaV.sync();
    this.iceV.sync();
    this.ovenV.sync();
  }
}

const INTROS: { level: number; title: string; icon: string; body: string }[] = [
  { level: 1, title: 'วิธีเล่น', icon: 'patty_cooked',
    body: 'แตะกล่องเนื้อเพื่อวางบนเตา พอสุกแล้วแตะพลิก สุกอีกด้านก็แตะย้ายลงจาน ใส่ขนมปังกับผักให้ตรงออเดอร์ แล้วลากจานไปให้ลูกค้า' },
  { level: MENU_UNLOCK.fries, title: 'เมนูใหม่: เฟรนช์ฟราย!', icon: 'fries',
    body: 'แตะหม้อทอด รอจนสุก แล้วลากเฟรนช์ฟรายไปเสิร์ฟ ทอดหนึ่งครั้งได้หลายที่' },
  { level: MENU_UNLOCK.soda, title: 'เมนูใหม่: น้ำอัดลม!', icon: 'soda_cup',
    body: 'แตะตู้น้ำ รอจนเต็มแก้ว แล้วลากไปเสิร์ฟ ด่านนี้ลูกค้าเริ่มสั่งทีละหลายอย่างแล้วนะ' },
  { level: MENU_UNLOCK.pizza, title: 'เมนูใหม่: พิซซ่า!', icon: 'pizza_base',
    body: 'แตะแป้ง ใส่หน้าถ้าลูกค้าสั่ง ลากเข้าเตาอบ พออบเสร็จก็ลากไปเสิร์ฟ อย่าปล่อยไว้นานจนไหม้' },
  { level: MENU_UNLOCK.icecream, title: 'เมนูใหม่: ไอศกรีม!', icon: 'cone_3',
    body: 'กดค้างที่เครื่องไอศกรีม ยิ่งกดนานยิ่งได้หลายลูก (สูงสุด 3) ปล่อยมือแล้วลากไปเสิร์ฟ' },
];
