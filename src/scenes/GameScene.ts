import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { musicJingle, playMusic, setMusicTempo, stopMusic } from '../music';
import { fit } from '../view/art';
import { createPizzaPrep, createPlate, plateAdd, plateToItem, prepAddBase, prepAddTopping } from '../core/assembly';
import { MENU_UNLOCK } from '../core/config';
import { createRound, plateForPatty, selectPlate, serve, tick, type RoundEvent, type RoundState } from '../core/round';
import {
  fryerStart, fryerTakePortion, grillFlip, grillPlace, grillTake, grillTrash, iceAddScoop, iceHoldEnd, iceMachinePress, iceTake,
  ovenInsert, ovenTake, ovenTrash, sodaPress, sodaTake,
} from '../core/stations';
import type { MenuId, OrderItem, PizzaTopping, Topping } from '../core/types';
import { kitchenStats } from '../core/upgrades';
import { syncShop } from '../net/ranking';
import { getSave, updateSave } from '../saveStore';
import { highestUnlockedLevel, recordEndless, recordRound } from '../core/save';
import { endlessSpec } from '../core/endless';
import { sfx, unlockAudio } from '../audio';
import { AssemblyView } from '../view/AssemblyView';
import { CustomerView } from '../view/CustomerView';
import { shake, type DropTarget } from '../view/drag';
import { FryerView } from '../view/FryerView';
import { GrillView } from '../view/GrillView';
import { IceCreamView } from '../view/IceCreamView';
import { OvenView } from '../view/OvenView';
import { SodaView } from '../view/SodaView';
import { COUNTER_Y, customerXs, FRYER, H, HUD_H, ICE, KITCHEN_Y, ROW_D_Y, SODA, TRASH, W } from '../view/layout';
import { burst, button, COLORS, panel, shade, text, tile, TXT } from '../view/ui';

/** Challenge plays a numbered level; open-shop (endless) plays timed rounds with no target. */
export interface GameData { level?: number; mode?: 'challenge' | 'endless' }

export class GameScene extends Phaser.Scene {
  private level = 1;
  private mode: 'challenge' | 'endless' = 'challenge';
  private endlessRound = 1;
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
  private introUp = false;
  private counting = false;
  private pauseLayer: Phaser.GameObjects.Container | null = null;
  private cdTimer: Phaser.Time.TimerEvent | null = null;
  private cdText!: Phaser.GameObjects.Text;
  private lastNum!: Phaser.GameObjects.Text;
  /** Visible screen edges in world x (wider than 0..W on wide phones). */
  private edgeL = 0;
  private edgeR = W;
  private timeBar!: Phaser.GameObjects.Graphics;
  private roundSec = 1;
  private lastSec = -1;
  private lastCombo = 0;

  constructor() {
    super('Game');
  }

  init(data: GameData): void {
    this.mode = data.mode ?? 'challenge';
    this.level = data.level ?? 1;
    this.finished = false;
    this.introUp = false;
    this.counting = false;
    this.pauseLayer = null;
    this.cdTimer = null;
    this.customers = [];
    this.lastSec = -1;
    this.lastCombo = 0;
  }

  protected stats() {
    return kitchenStats(getSave().upgrades);
  }

  create(): void {
    centerView(this);
    this.input.dragDistanceThreshold = 8;
    playMusic('kitchen');
    const stats = this.stats();
    const seed = (Date.now() ^ (this.level * 7919)) >>> 0;
    if (this.mode === 'endless') {
      const save = getSave();
      const spec = endlessSpec(save.endless.rounds, highestUnlockedLevel(save));
      this.level = spec.level;
      this.endlessRound = save.endless.rounds + 1;
      this.s = createRound(spec.level, stats, seed, { spec, seconds: stats.openSec, scored: false });
    } else {
      this.s = createRound(this.level, stats, seed);
    }
    this.roundSec = this.s.timeLeft;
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
    this.asmV = new AssemblyView(this, () => this.s.plates, () => this.s.activePlate, {
      targets,
      onTapPattyBox: () => {
        if (grillPlace(this.s.grill) >= 0) sfx('sizzle');
        else { sfx('reject'); shake(this, this.asmV.tiles.pattyBox); }
      },
      onTapPart: (part: 'bun' | Topping) => {
        if (plateAdd(this.s.plates[this.s.activePlate], part)) sfx('tap');
        else { sfx('reject'); shake(this, this.asmV.tiles[part]); }
      },
      onSelectPlate: (i) => { selectPlate(this.s, i); },
      onPlateDrop: (i, t) => {
        if (t.id === 'trash') { this.s.plates[i] = createPlate(); sfx('trash'); return true; }
        const item = plateToItem(this.s.plates[i]);
        if (!item) { this.rejectAt(t); return false; }
        return this.dropServe(t, item, () => { this.s.plates[i] = createPlate(); });
      },
    });
    this.trash = tile(this, TRASH.x, TRASH.y, 'trash', () => undefined, 96, 0.7, 0xdfe7ea).setDepth(30);

    const has = (m: MenuId) => this.s.spec.menu.includes(m);
    this.sodaV = new SodaView(this, this.s.sodas, stats, {
      targets,
      onTap: () => { if (has('soda') && sodaPress(this.s.sodas) >= 0) sfx('tap'); },
      onCupDrop: (i, t) => this.dropServe(t, { kind: 'soda' }, () => sodaTake(this.s.sodas[i])),
    });
    this.iceV = new IceCreamView(this, this.s.ices, {
      targets,
      onHoldStart: () => {
        if (!has('icecream')) return;
        // an empty unit starts a new cone (hold to fill); otherwise a waiting cone gets a scoop
        const i = iceMachinePress(this.s.ices);
        if (i >= 0) sfx(this.s.ices[i].holding ? 'tap' : 'ready');
      },
      onHoldEnd: () => {
        const m = this.s.ices.find((x) => x.holding);
        if (!m) return;
        iceHoldEnd(m);
        sfx('ready');
      },
      onConeTap: (i) => { if (has('icecream') && iceAddScoop(this.s.ices[i])) sfx('ready'); },
      onConeDrop: (i, t) => {
        const cone = this.s.ices[i].cone;
        if (cone === 0) return false;
        return this.dropServe(t, { kind: 'icecream', scoops: cone }, () => iceTake(this.s.ices[i]));
      },
    });
    this.ovenV = new OvenView(this, () => this.s.pizzaPrep, this.s.ovens, stats, {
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
        if (t.id.startsWith('oven') && ovenInsert(this.s.ovens[Number(t.id.slice(4))], this.s.pizzaPrep)) { sfx('sizzle'); return true; }
        if (t.id.startsWith('c')) this.rejectAt(t);
        else sfx('reject');
        return false;
      },
      onPizzaDrop: (i, t) => {
        const oven = this.s.ovens[i];
        if (t.id === 'trash') {
          if (!ovenTrash(oven)) return false;
          sfx('trash');
          return true;
        }
        if (oven.phase !== 'done') { this.rejectAt(t); return false; }
        return this.dropServe(t, { kind: 'pizza', topping: oven.topping }, () => ovenTake(oven));
      },
    });

    this.lockStations();
    this.cdText = text(this, W / 2, H / 2, '', 160, '#ffffff', true).setStroke('#2a1430', 16).setDepth(150).setVisible(false);
    this.lastNum = text(this, W / 2, H / 2 + 40, '', 220, '#ffffff', true).setDepth(45).setAlpha(0).setStroke('#2a1430', 14);
    this.syncAll();
    if (!this.maybeIntro()) this.startCountdown();
  }

  /** Round is frozen while an intro card, the 3-2-1 countdown or the pause menu is up. */
  private get frozen(): boolean {
    return this.finished || this.introUp || this.counting || this.pauseLayer !== null;
  }

  /** 3 - 2 - 1 - เปิดร้าน! before the clock starts. Pausing cancels it; resuming starts it again. */
  private startCountdown(): void {
    this.cdTimer?.remove(false);
    this.counting = true;
    const steps = ['3', '2', '1', 'เปิดร้าน!'];
    let i = 0;
    const show = (): void => {
      const last = i === steps.length - 1;
      this.tweens.killTweensOf(this.cdText);
      this.cdText.setText(steps[i]).setFontSize(last ? 120 : 170).setVisible(true).setAlpha(1).setScale(0.4);
      this.tweens.add({ targets: this.cdText, scale: 1, duration: 260, ease: 'Back.Out' });
      sfx(last ? 'go' : 'tick');
      i++;
      this.cdTimer = this.time.delayedCall(last ? 650 : 800, () => {
        if (!last) return show();
        this.tweens.add({ targets: this.cdText, alpha: 0, duration: 150, onComplete: () => this.cdText.setVisible(false) });
        this.cdTimer = null;
        this.counting = false;
      });
    };
    show();
  }

  private cancelCountdown(): void {
    this.cdTimer?.remove(false);
    this.cdTimer = null;
    this.tweens.killTweensOf(this.cdText);
    this.cdText.setVisible(false);
  }

  /** Before the first try of a level that introduces a menu item, explain it. */
  private maybeIntro(): boolean {
    if (this.mode === 'endless') return false;
    if ((getSave().stars[this.level] ?? 0) > 0) return false;
    const intro = INTROS.find((i) => i.level === this.level);
    if (!intro) return false;
    this.introUp = true;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.55).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    const card = panel(this, W / 2, 370, 640, 520);
    const title = text(this, W / 2, 170, intro.title, 50, '#ff7eb6', true);
    const img = this.add.image(W / 2, 285, intro.icon);
    img.setScale(150 / Math.max(img.width, img.height));
    const body = text(this, W / 2, 425, intro.body, 30, TXT.soft).setAlign('center').setWordWrapWidth(520);
    const go = button(this, W / 2, 550, 'เริ่มเลย!', () => {
      layer.destroy();
      this.introUp = false;
      if (!this.pauseLayer) this.startCountdown();
    }, { w: 300, h: 90, fill: COLORS.lettuce });
    const layer = this.add.container(0, 0, [bg, card, title, img, body, go]).setDepth(200);
    return true;
  }

  private drawBackground(): void {
    // each strip is mirrored on both sides so screens wider than 16:9 continue the room seamlessly
    const strip = (key: string, y: number, h: number, depth: number): void => {
      for (const dx of [-W, 0, W]) {
        this.add.image(dx, y, key).setOrigin(0).setDisplaySize(W, h).setFlipX(dx !== 0).setDepth(depth);
      }
    };
    strip('bg_wall', 0, COUNTER_Y, 0);
    // counter is drawn above customers so their bodies tuck behind it
    strip('counter', COUNTER_Y, KITCHEN_Y - COUNTER_Y + 10, 20);
    strip('bg_kitchen', KITCHEN_Y + 8, H - KITCHEN_Y - 8, 1);
  }

  private drawHud(): void {
    const { left: L, right: R } = edges(this);
    this.edgeL = L;
    this.edgeR = R;
    const g = this.add.graphics().setDepth(50);
    g.fillStyle(COLORS.nightDeep, 0.92).fillRect(FULL.x, FULL.y, FULL.w, HUD_H - FULL.y);
    g.fillStyle(COLORS.ink, 1).fillRect(FULL.x, HUD_H - 2, FULL.w, 6);
    g.fillStyle(COLORS.tomato, 1).fillRect(FULL.x, HUD_H - 2, FULL.w, 3);
    // timer capsule
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(W / 2 - 92, 6, 184, 52, 26);
    g.fillStyle(COLORS.panel, 1).fillRoundedRect(W / 2 - 89, 9, 178, 46, 23);
    // coin capsule
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(R - 196, 6, 178, 52, 26);
    g.fillStyle(COLORS.panel, 1).fillRoundedRect(R - 193, 9, 172, 46, 23);
    const pauseBtn = this.add.container(L + 44, HUD_H / 2 - 2).setDepth(51).setSize(84, 84);
    const pg = this.add.graphics();
    pg.fillStyle(COLORS.ink, 1).fillRoundedRect(-27, -27, 54, 58, 16);
    pg.fillStyle(shade(COLORS.indigo, 0.6), 1).fillRoundedRect(-24, -21, 48, 48, 13);
    pg.fillStyle(COLORS.indigo, 1).fillRoundedRect(-24, -24, 48, 46, 13);
    pg.fillStyle(0xffffff, 1).fillRoundedRect(-9, -12, 7, 22, 3).fillRoundedRect(2, -12, 7, 22, 3);
    pauseBtn.add(pg);
    pauseBtn.setInteractive({ useHandCursor: true }).on('pointerup', () => this.pause('หยุดชั่วคราว'));
    const label = this.mode === 'endless' ? `เปิดร้าน · รอบ ${this.endlessRound}` : `ด่าน ${this.level}`;
    text(this, L + 96, HUD_H / 2 - 2, label, 32, TXT.main, true).setOrigin(0, 0.5).setDepth(51);
    this.timeText = text(this, W / 2, 30, '', 44, '#ffffff', true).setDepth(51);
    this.timeBar = this.add.graphics().setDepth(49);
    if (this.mode === 'challenge') text(this, W / 2 + 110, 32, `เป้า ${this.s.spec.targetCoins}`, 26, TXT.soft).setOrigin(0, 0.5).setDepth(51);
    this.add.image(R - 168, 32, 'coin').setDisplaySize(42, 42).setDepth(51);
    this.coinText = text(this, R - 98, 32, '0', 32, TXT.gold, true).setDepth(51);
    this.comboText = text(this, R - 340, 32, '', 32, TXT.gold, true).setDepth(51);
  }

  /** Stations whose menu item is not unlocked yet are dimmed and do nothing. */
  private lockStations(): void {
    const has = (m: MenuId) => this.s.spec.menu.includes(m);
    if (!has('fries')) this.lockedOverlay(FRYER.x, 472, 132, 264, MENU_UNLOCK.fries);
    if (!has('soda')) this.lockedOverlay(SODA.x, 472, 132, 264, MENU_UNLOCK.soda);
    if (!has('icecream')) this.lockedOverlay(ICE.x, 472, 132, 264, MENU_UNLOCK.icecream);
    if (!has('pizza')) {
      this.lockedOverlay(855, 466, 290, 172, MENU_UNLOCK.pizza);
      this.lockedOverlay(920, ROW_D_Y, 330, 112, MENU_UNLOCK.pizza, false);
    }
  }

  private lockedOverlay(x: number, y: number, w: number, h: number, level: number, label = true): void {
    const g = this.add.graphics().setDepth(60);
    g.fillStyle(COLORS.nightDeep, 0.78).fillRoundedRect(x - w / 2, y - h / 2, w, h, 18);
    g.lineStyle(2, COLORS.lavender, 0.5).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 18);
    if (label) {
      fit(this.add.image(x, y - 26, 'lock'), 52, 52).setDepth(61);
      text(this, x, y + 34, `ปลดล็อก\nด่าน ${level}`, 24, '#ffffff', true).setDepth(61).setAlign('center');
    } else {
      fit(this.add.image(x, y, 'lock'), 44, 44).setDepth(61);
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
    this.s.ovens.forEach((_, i) => t.push({ id: `oven${i}`, bounds: () => this.ovenV.ovenBounds(i) }));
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
    burst(this, this.xs[slot], 200, 8);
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
      const pi = plateForPatty(this.s);
      if (pi < 0) {
        sfx('reject');
        shake(this, this.asmV.plates[this.s.activePlate]);
        return;
      }
      grillTake(this.s.grill, i);
      plateAdd(this.s.plates[pi], 'patty');
      sfx('tap');
    }
  }

  /** Freezes the round and shows an overlay; used by the pause button and when the app is backgrounded. */
  pause(title: string): void {
    if (this.finished || this.pauseLayer) return;
    if (this.counting) this.cancelCountdown();
    stopMusic();
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.55).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    const t = text(this, W / 2, 190, title, 64, '#ffffff', true).setStroke('#2a1430', 10);
    const resume = button(this, W / 2, 330, 'เล่นต่อ', () => this.resume(), { w: 380, h: 110, fill: COLORS.lettuce });
    const endless = this.mode === 'endless';
    const quit = button(this, W / 2, 470, endless ? 'ออกจากร้าน' : 'ออกจากด่าน', () => this.scene.start(endless ? 'Menu' : 'LevelMap'), { w: 380, fill: 0xffffff });
    const note = text(this, W / 2, 560, endless ? 'ออกกลางรอบ เงินรอบนี้จะไม่ถูกบันทึก' : 'ออกกลางด่าน รอบนี้จะไม่ถูกบันทึก', 26, '#ffffff');
    this.pauseLayer = this.add.container(0, 0, [bg, t, resume, quit, note]).setDepth(200);
  }

  private resume(): void {
    unlockAudio();
    this.pauseLayer?.destroy();
    this.pauseLayer = null;
    playMusic('kitchen');
    if (Math.ceil(this.s.timeLeft) <= 10) setMusicTempo(1.25);
    if (this.counting && !this.introUp) this.startCountdown();
  }

  update(_t: number, deltaMs: number): void {
    if (this.frozen) return;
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
          burst(this, this.xs[e.slot], 190, 22);
          this.coinFly(this.xs[e.slot], 160, e.coins);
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
    this.tweens.add({ targets: t, x: this.edgeR - 98, y: 32, scale: 0.5, alpha: 0.2, delay: 550, duration: 400, onComplete: () => t.destroy() });
    this.time.delayedCall(900, () => this.pop(this.coinText, 1.3));
  }

  private finish(coins: number, stars: 0 | 1 | 2 | 3): void {
    this.finished = true;
    // Save right away: the app may be closed or evicted while the banner shows.
    const endless = this.mode === 'endless';
    updateSave((sv) => ({ ...(endless ? recordEndless(sv, coins) : recordRound(sv, this.level, coins, stars)), syncPending: true }));
    void syncShop();
    this.syncAll();
    stopMusic();
    if (!musicJingle(endless || stars > 0 ? 'win' : 'end')) sfx(endless || stars > 0 ? 'win' : 'lose');
    const g = this.add.graphics().setDepth(90);
    g.fillStyle(0x000000, 0.45).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    const t = text(this, W / 2, H / 2, endless ? 'ปิดร้าน!' : 'หมดเวลา!', 96, '#ffffff', true).setStroke('#2a1430', 12).setDepth(91).setScale(0.3);
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.Out' });
    this.input.enabled = false;
    this.time.delayedCall(1300, () => {
      this.input.enabled = true;
      this.scene.start('Result', endless ? { mode: 'endless', level: this.level, coins, stars: 0 } : { mode: 'challenge', level: this.level, coins, stars });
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
    this.timeText.setColor(sec <= 10 ? TXT.bad : '#ffffff');
    if (sec !== this.lastSec) {
      if (sec <= 10 && sec > 0 && this.lastSec !== -1) {
        if (sec === 10) setMusicTempo(1.25);
        this.pop(this.timeText, 1.3);
        sfx('tick');
      }
      if (sec <= 3 && sec > 0 && this.lastSec !== -1) {
        this.tweens.killTweensOf(this.lastNum);
        this.lastNum.setText(String(sec)).setAlpha(0.35).setScale(1.2);
        this.tweens.add({ targets: this.lastNum, alpha: 0, scale: 0.9, duration: 900 });
      }
      this.lastSec = sec;
    }
    const frac = Math.max(0, this.s.timeLeft / this.roundSec);
    const barColor = sec <= 10 ? COLORS.tomato : sec <= 20 ? COLORS.mustard : COLORS.lettuce;
    this.timeBar.clear();
    const span = this.edgeR - this.edgeL;
    this.timeBar.fillStyle(COLORS.nightDeep, 0.85).fillRect(this.edgeL, HUD_H + 1, span, 8);
    this.timeBar.fillStyle(barColor, 1).fillRect(this.edgeL, HUD_H + 1, span * frac, 8);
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
    body: 'แตะเครื่องไอศกรีมได้ 1 ลูก แตะซ้ำเพิ่มทีละลูก (สูงสุด 3) หรือกดค้างให้ไหลเอง แล้วลากไปเสิร์ฟ' },
];
