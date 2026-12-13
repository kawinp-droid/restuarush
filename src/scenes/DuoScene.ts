import Phaser from 'phaser';
import { sfx } from '../audio';
import { ROUND_SEC, TRAY_SLOTS } from '../core/duo/config';
import { canTakeFromTray, halfPlateDish, halfPlateRuined } from '../core/duo/half';
import { duoDishes, roleParts, type DuoRound } from '../core/duo/menu';
import type { DuoAction } from '../core/duo/bot';
import type { DuoOrder } from '../core/duo/round';
import { targetScore } from '../core/duo/tournament';
import { castKey } from '../core/contest/cast';
import { component, type CookStation } from '../core/contest/menu';
import { t, type TextKey } from '../i18n';
import { contestImage, queueContestArt } from '../view/contestArt';
import { partCells } from '../view/contestLayout';
import { H, W } from '../view/layout';
import type { PartnerFigure } from '../view/PartnerFigure';
import { createChefFigure } from '../view/chefFigure';
import { recipeCard } from '../view/recipeCard';
import { centerView, FULL } from '../view/screen';
import { bar, button, COLORS, panel, setButtonEnabled, text, TXT } from '../view/ui';
import { clock } from './ContestScene';
import { versionOverlay } from './duoOverlays';
import { keepDuoRound, type DuoCarry } from './duoSession';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

// layout (design 1280×720), the contest kitchen's rows: orders on top, the partner behind the counter,
// the shared tray on the counter, this phone's own stations in front.
const ORDER_Y = 72;
const ORDER_H = 118;
const ORDER_W = 300;
const COUNTER_TOP = 376;
const COUNTER_H = 72;
const SHELF_Y = COUNTER_TOP + COUNTER_H / 2;
const LEFT_X = 20;
const RIGHT_X = 1262;
const STATION_TOP = 454;
const STATION_BOTTOM = 716;
const SLOT_Y = 494;
const SLOT_H = 70;
const PART_TOP = 536;
const PART_BOTTOM = 712;
const PLATE_L = 884;
const PLATE_X = (PLATE_L + RIGHT_X) / 2;
const PLATE_Y = 560;
const TOOL_Y = 672;
const TRAY_W = 112;
const TRAY_X = W / 2;
const PARTNER_X = 1130;

type Obj = Phaser.GameObjects.GameObject & { destroy(): void };
type Pic = Obj & Phaser.GameObjects.Components.Transform & Phaser.GameObjects.Components.Alpha & Phaser.GameObjects.Components.Depth & Phaser.GameObjects.Components.Visible;
interface SlotUi { box: Phaser.GameObjects.Graphics; pic: Pic | null; comp: string | null; cx: number; w: number }
interface OrderUi { id: number; box: Phaser.GameObjects.Container; patience: Phaser.GameObjects.Graphics; frame: Phaser.GameObjects.Graphics; ticks: Phaser.GameObjects.Graphics[] }

/**
 * One phone's half of the duo kitchen. Role A cooks protein and sauce and puts them on the shared tray;
 * role B cooks veg and pastry, takes the tray's parts, plates up and serves (tap the plate, then an order).
 * The DuoSession runs the round; this screen only draws it and turns taps into actions.
 */
export class DuoScene extends Phaser.Scene {
  private c!: DuoCarry;
  private stationUi: { st: CookStation; slots: SlotUi[] }[] = [];
  private orderUi: OrderUi[] = [];
  private orderKey = '';
  private trayUi: { box: Phaser.GameObjects.Graphics; pic: Pic | null; part: string | null }[] = [];
  private shelfLayer!: Phaser.GameObjects.Container;
  private shelfKey = '';
  private plateLayer: Phaser.GameObjects.Container | null = null;
  private emptyPlate: Pic | null = null;
  private plateKey = '';
  private plateHint: Phaser.GameObjects.Text | null = null;
  private armed = false;
  private hud!: { time: Phaser.GameObjects.Text; score: Phaser.GameObjects.Text; target: Phaser.GameObjects.Text };
  private partner!: PartnerFigure;
  private overlay: Phaser.GameObjects.Container | null = null;
  private overlayKey = '';
  private lastScore = 0;
  private hadBot = false;
  private left = false;
  private surrenderBtn: Phaser.GameObjects.Container | null = null;
  private surrenderText: Phaser.GameObjects.Text | null = null;
  private surrenderKey = '';

  constructor() {
    super('Duo');
  }

  init(c: DuoCarry): void {
    this.c = c;
    this.stationUi = [];
    this.orderUi = [];
    this.orderKey = '';
    this.trayUi = [];
    this.shelfKey = '';
    this.plateLayer = null;
    this.emptyPlate = null;
    this.plateKey = '';
    this.plateHint = null;
    this.armed = false;
    this.overlay = null;
    this.overlayKey = '';
    this.lastScore = 0;
    this.hadBot = c.session.withBot;
    this.left = false;
    this.surrenderBtn = null;
    this.surrenderText = null;
    this.surrenderKey = '';
  }

  preload(): void {
    queueContestArt(this);
  }

  /** The window test scripts read (dev only). */
  get session() {
    return this.c.session;
  }

  private get round(): DuoRound {
    return this.c.session.round;
  }

  private pic(x: number, y: number, key: string, w: number, h: number): Pic {
    return contestImage(this, x, y, key, w, h) as unknown as Pic;
  }

  create(): void {
    centerView(this);
    const s = this.c.session;
    const mode = this.round === 3 ? 'allStar' : 'normal';
    this.pic(W / 2, 360, castKey(mode, 'contest_bg'), FULL.w, 720).setDepth(-10);
    const floorTop = COUNTER_TOP + COUNTER_H - 4;
    if (this.textures.exists('bg_kitchen')) {
      this.add.image(FULL.x, floorTop, 'bg_kitchen').setOrigin(0).setDisplaySize(FULL.w, FULL.y + FULL.h - floorTop).setDepth(-9);
    }

    const hudBg = this.add.graphics();
    hudBg.fillStyle(0x1b1028, 0.88).fillRect(FULL.x, 0, FULL.w, 64);
    text(this, 20, 32, `${tx('duo.round', { n: this.round })} · ${tx(`duo.roundName.${this.round}`)}`, 26, TXT.gold, true).setOrigin(0, 0.5);
    this.hud = {
      time: text(this, W / 2, 32, '', 36, '#ffffff', true),
      score: text(this, 870, 32, '', 30, TXT.good, true),
      target: text(this, 1065, 32, '', 24, TXT.soft, true),
    };

    // online only: surrender ends the round once BOTH phones have pressed it (see DuoSession.surrender)
    if (this.c.link && !s.withBot) {
      this.surrenderBtn = button(this, 1210, 32, tx('duo.surrender'), () => {
        sfx('tap');
        s.surrender();
        if (this.surrenderBtn) setButtonEnabled(this.surrenderBtn, false, COLORS.grey);
      }, { w: 140, h: 52, size: 24, fill: COLORS.tomato });
      this.surrenderText = text(this, 1268, 82, '', 20, TXT.gold, true).setOrigin(1, 0).setStroke('#2a1430', 6);
    }

    this.partner = createChefFigure(this, PARTNER_X, COUNTER_TOP + 110, {
      cfg: this.c.session.partner.chef,
      mode: this.round === 3 ? 'allStar' : 'normal',
    });
    this.buildCounter();
    const mine = s.half.role === 'A' ? (['protein', 'sauce'] as const) : (['veg', 'pastry'] as const);
    const right = s.half.role === 'A' ? RIGHT_X : PLATE_L - 14;
    const colW = (right - LEFT_X) / mine.length;
    mine.forEach((st, i) => this.buildStation(st, LEFT_X + colW * i + 4, colW - 8));
    if (s.half.role === 'B') this.buildPlate();
    this.sync();
  }

  private act(a: DuoAction, ok: Parameters<typeof sfx>[0] = 'tap'): boolean {
    const done = this.c.session.act(a);
    sfx(done ? ok : 'reject');
    this.sync();
    return done;
  }

  // ---- building -------------------------------------------------------------------------------

  /** The counter: the shared tray in the middle, B's own pass shelf on its left. */
  private buildCounter(): void {
    if (this.textures.exists('contest_counter')) {
      this.add.image(W / 2, COUNTER_TOP, 'contest_counter').setOrigin(0.5, 0).setDisplaySize(FULL.w, COUNTER_H + 10).setDepth(10);
    } else {
      const g = this.add.graphics().setDepth(10);
      g.fillStyle(0xbfc5d2, 1).fillRect(FULL.x, COUNTER_TOP, FULL.w, COUNTER_H);
      g.fillStyle(0xeef1f6, 1).fillRect(FULL.x, COUNTER_TOP, FULL.w, 8);
      g.fillStyle(0x7e8496, 1).fillRect(FULL.x, COUNTER_TOP + COUNTER_H - 8, FULL.w, 8);
    }
    // the tray: a wooden board with three spots
    const trayL = TRAY_X - (TRAY_SLOTS * TRAY_W) / 2 - 10;
    const board = this.add.graphics().setDepth(11);
    board.fillStyle(0x8a5a2b, 1).fillRoundedRect(trayL, COUNTER_TOP + 2, TRAY_SLOTS * TRAY_W + 20, COUNTER_H - 4, 14);
    board.lineStyle(3, 0x2a1430, 0.7).strokeRoundedRect(trayL, COUNTER_TOP + 2, TRAY_SLOTS * TRAY_W + 20, COUNTER_H - 4, 14);
    text(this, TRAY_X, COUNTER_TOP - 14, tx('duo.tray'), 18, '#ffffff', true).setStroke('#2a1430', 0).setBackgroundColor('#8a5a2b').setPadding(10, 1, 10, 1).setDepth(12);
    for (let i = 0; i < TRAY_SLOTS; i++) {
      const x = TRAY_X + (i - (TRAY_SLOTS - 1) / 2) * TRAY_W;
      const box = this.add.graphics().setDepth(12);
      this.trayUi.push({ box, pic: null, part: null });
      const hit = this.add.rectangle(x, SHELF_Y, TRAY_W - 6, COUNTER_H, 0xffffff, 0.001).setInteractive({ useHandCursor: true }).setDepth(15);
      hit.on('pointerup', () => this.tapTray(i));
    }
    this.shelfLayer = this.add.container(0, 0).setDepth(12);
    if (this.c.session.half.role === 'A') {
      text(this, (LEFT_X + trayL) / 2, SHELF_Y, tx('duo.roleA'), 20, '#ffffff', true).setStroke('#2a1430', 6).setWordWrapWidth(trayL - LEFT_X - 20).setAlign('center').setDepth(12);
    }
  }

  private tapTray(i: number): void {
    const s = this.c.session;
    if (s.phase !== 'playing') return;
    if (s.half.role === 'A') return void sfx('reject');
    const part = s.view.tray[i];
    if (!part) return void sfx('reject');
    this.act({ kind: 'pop', slot: i }, canTakeFromTray(s.half, part) ? 'flip' : 'reject');
  }

  /** One of this phone's cook stations: tap a part to cook it, tap a ready slot to pass it on. */
  private buildStation(st: CookStation, x: number, w: number): void {
    const s = this.c.session;
    this.counterBlock(x, w, 'counter_steel');
    text(this, x + w / 2, STATION_TOP + 2, tx(`contest.station.${st}`), 18, TXT.gold, true).setStroke('#2a1430', 0).setBackgroundColor('#1b1028').setPadding(10, 2, 10, 2).setDepth(13);
    const slots: SlotUi[] = [];
    const n = s.half.stations[st]!.length;
    const slotW = Math.min(150, (w - 20 - (n - 1) * 8) / n);
    const left = x + w / 2 - (n * slotW + (n - 1) * 8) / 2;
    for (let i = 0; i < n; i++) {
      const cx = left + slotW / 2 + i * (slotW + 8);
      slots.push({ box: this.add.graphics().setDepth(11), pic: null, comp: null, cx, w: slotW });
      const hit = this.add.rectangle(cx, SLOT_Y, slotW, SLOT_H, 0xffffff, 0.001).setInteractive({ useHandCursor: true }).setDepth(14);
      hit.on('pointerup', () => this.tapSlot(st, i));
    }
    this.stationUi.push({ st, slots });
    const parts = [...roleParts(this.round, s.half.role)].filter((c) => component(c).station === st);
    const cells = partCells(parts.length, x, w, PART_TOP, PART_BOTTOM);
    parts.forEach((p, i) => {
      const c = cells[i];
      const g = this.add.graphics().setDepth(10);
      g.fillStyle(0x2a1d3a, 0.22).fillRoundedRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, 10);
      this.pic(c.x, c.y, `comp_${p}`, c.w - 8, c.h - 8).setDepth(11);
      const hit = this.add.rectangle(c.x, c.y, c.w, c.h, 0xffffff, 0.001).setInteractive({ useHandCursor: true }).setDepth(14);
      hit.on('pointerup', () => {
        if (this.c.session.phase === 'playing') this.act({ kind: 'cook', station: st, comp: p }, 'sizzle');
      });
    });
  }

  private tapSlot(st: CookStation, i: number): void {
    const s = this.c.session;
    if (s.phase !== 'playing') return;
    const slot = s.half.stations[st]![i];
    if (slot.phase === 'burnt') this.act({ kind: 'trash', station: st, slot: i }, 'trash');
    else if (slot.phase !== 'ready') sfx('reject');
    else if (s.half.role === 'A') {
      if (!s.view.tray.includes(null)) this.toast(tx('duo.trayFull'), TRAY_X, COUNTER_TOP - 40, TXT.bad);
      this.act({ kind: 'push', station: st, slot: i }, 'flip');
    } else this.act({ kind: 'shelf', station: st, slot: i });
  }

  private counterBlock(x: number, w: number, art: string): void {
    const h = STATION_BOTTOM - STATION_TOP + 14;
    const y = STATION_TOP - 10;
    if (!this.textures.exists(art)) {
      panel(this, x + w / 2, y + h / 2, w, h, 0x3b2c50).setDepth(9);
      return;
    }
    const k = 0.55;
    this.add.nineslice(x + w / 2, y + h / 2, art, undefined, w / k, h / k, 56, 56, 48, 78).setScale(k).setDepth(9);
  }

  /** B's plate: tap a shelf part or a garnish to add it, tap the finished plate then an order to serve. */
  private buildPlate(): void {
    this.counterBlock(PLATE_L, RIGHT_X - PLATE_L, 'counter_wood');
    this.emptyPlate = this.pic(PLATE_X, PLATE_Y, 'contest_plate', 300, 150).setDepth(10);
    this.plateLayer = this.add.container(PLATE_X, PLATE_Y).setDepth(12);
    this.plateHint = text(this, PLATE_X, STATION_TOP + 6, '', 20, TXT.gold, true).setStroke('#2a1430', 6).setDepth(13);
    const hit = this.add.rectangle(PLATE_X, PLATE_Y, 300, 150, 0xffffff, 0.001).setInteractive({ useHandCursor: true }).setDepth(14);
    hit.on('pointerup', () => {
      const s = this.c.session;
      if (s.phase !== 'playing') return;
      if (!halfPlateDish(s.half)) return void sfx('reject');
      this.armed = !this.armed;
      sfx('tap');
      this.sync();
    });
    const garnish = [...roleParts(this.round, 'B')].filter((c) => component(c).station === 'plate');
    // the garnishes share the row under the plate (up to four), the clear button sits in the top corner
    const pitch = Math.min(112, (RIGHT_X - PLATE_L - 8) / garnish.length);
    garnish.forEach((g, i) => {
      const x = PLATE_L + 4 + pitch * (i + 0.5);
      const bg = this.add.graphics().setDepth(10);
      bg.fillStyle(0xffffff, 0.12).fillRoundedRect(x - (pitch - 8) / 2, TOOL_Y - 36, pitch - 8, 72, 12);
      this.pic(x, TOOL_Y, `comp_${g}`, Math.min(84, pitch - 16), 60).setDepth(11);
      const h = this.add.rectangle(x, TOOL_Y, pitch - 8, 72, 0xffffff, 0.001).setInteractive({ useHandCursor: true }).setDepth(14);
      h.on('pointerup', () => {
        if (this.c.session.phase === 'playing') this.act({ kind: 'plate', comp: g }, 'flip');
      });
    });
    button(this, RIGHT_X - 46, STATION_TOP + 30, tx('duo.clearPlate'), () => {
      if (this.c.session.phase !== 'playing') return;
      this.armed = false;
      this.act({ kind: 'clear' }, 'trash');
    }, { w: 84, h: 50, size: 22, fill: COLORS.tomato }).setDepth(15);
  }

  // ---- every frame ----------------------------------------------------------------------------

  update(_t: number, deltaMs: number): void {
    if (this.left) return;
    const s = this.c.session;
    s.tick(Math.min(deltaMs, 100) / 1000);
    if (s.phase === 'roundEnd' || s.phase === 'champion') {
      this.left = true;
      const prize = keepDuoRound(this.c);
      this.time.delayedCall(900, () => this.scene.start('DuoResult', { ...this.c, prize }));
      this.showOverlay('end');
      return;
    }
    if (s.withBot && !this.hadBot && this.c.link) this.toast(tx('duo.botTook'), W / 2, 250, TXT.gold);
    this.hadBot = s.withBot;
    // once the bot has the partner's seat there is nobody left to surrender with
    if (s.withBot && this.surrenderBtn) {
      this.surrenderBtn.destroy();
      this.surrenderBtn = null;
      this.surrenderText?.destroy();
      this.surrenderText = null;
      this.surrenderKey = '';
    } else if (this.surrenderBtn && this.surrenderText) {
      const key = s.surrenderMe && s.surrenderPeer ? 'done' : s.surrenderMe ? 'me' : s.surrenderPeer ? 'peer' : '';
      if (key !== this.surrenderKey) {
        this.surrenderKey = key;
        this.surrenderText.setText(key === 'me' ? tx('duo.surrenderWait') : key === 'peer' ? tx('duo.partnerSurrendered') : '');
        if (key === 'me' || key === 'done') setButtonEnabled(this.surrenderBtn, false, COLORS.grey);
      }
    }
    this.sync();
  }

  private sync(): void {
    const s = this.c.session;
    const v = s.view;
    this.hud.time.setText(clock(v.timeLeft)).setColor(v.timeLeft < 20 ? TXT.bad : '#ffffff');
    this.hud.score.setText(tx('duo.score', { n: v.score }));
    const target = targetScore(this.round, s.run?.aiAlive ?? [], 1 - v.timeLeft / ROUND_SEC);
    this.hud.target.setText(tx('duo.target', { n: target })).setColor(v.score >= target ? TXT.good : TXT.soft);
    if (v.score !== this.lastScore) {
      const d = v.score - this.lastScore;
      this.toast(`${d > 0 ? '+' : ''}${d}`, 870, 90, d > 0 ? TXT.good : TXT.bad);
      sfx(d > 0 ? 'coin' : 'angry');
      this.lastScore = v.score;
    }
    this.partner.setProfile(s.withBot ? { name: tx('duo.botName'), avatar: null, chef: s.partner.chef } : s.partner);
    this.partner.setState(s.partner.anim);
    this.syncOrders(v.orders);
    this.syncTray(v.tray);
    this.syncStations();
    if (s.half.role === 'B') {
      this.syncShelf();
      this.syncPlate();
    }
    this.syncOverlay();
  }

  private syncOrders(orders: readonly DuoOrder[]): void {
    const s = this.c.session;
    const key = orders.map((o) => o.id).join(',');
    if (key !== this.orderKey) {
      this.orderKey = key;
      this.orderUi.forEach((o) => o.box.destroy());
      this.orderUi = orders.map((o, i) => this.orderCard(o, LEFT_X + i * (ORDER_W + 10)));
    }
    const plate = s.half.plate;
    const dish = halfPlateDish(s.half);
    this.orderUi.forEach((ui) => {
      const o = orders.find((x) => x.id === ui.id)!;
      const d = duoDishes(this.round).find((x) => x.id === o.dish)!;
      ui.patience.clear();
      const f = o.patience / o.patienceMax;
      bar(ui.patience, ORDER_W / 2, ORDER_H - 10, ORDER_W - 24, 9, f, f < 0.3 ? 0xff5d6c : 0x5ee07a);
      const building = plate.length > 0 && plate.length <= d.recipe.length && plate.every((c, i) => c === d.recipe[i]);
      ui.ticks.forEach((tk, i) => tk.setVisible(building && i < plate.length));
      ui.frame.setVisible((this.armed && dish?.id === o.dish) || building);
    });
  }

  private orderCard(o: DuoOrder, x: number): OrderUi {
    const d = duoDishes(this.round).find((dd) => dd.id === o.dish)!;
    const box = this.add.container(x, ORDER_Y).setDepth(30);
    const g = this.add.graphics();
    g.fillStyle(0x1b1028, 0.86).fillRoundedRect(0, 0, ORDER_W, ORDER_H, 14);
    box.add(g);
    box.add(contestImage(this, 46, 44, `dish_${d.id}`, 80, 64) as unknown as Obj);
    box.add(text(this, 94, 18, tx(`contest.dish.${d.id}`), 17, TXT.gold, true).setOrigin(0, 0.5));
    const mineSet = roleParts(this.round, this.c.session.half.role);
    const n = d.recipe.length;
    const step = Math.min(44, (ORDER_W - 100) / n);
    const ticks: Phaser.GameObjects.Graphics[] = [];
    d.recipe.forEach((c, j) => {
      const cx = 94 + step / 2 + j * step;
      const cy = 60;
      const p = contestImage(this, cx, cy, `comp_${c}`, step - 4, 34) as unknown as Pic;
      // the partner's parts are dimmed: this phone does not make them
      p.setAlpha(mineSet.has(c) ? 1 : 0.55);
      box.add(p);
      const tick = this.add.graphics({ x: cx + step / 2 - 10, y: cy + 12 }).setVisible(false);
      tick.fillStyle(0x2fbf5a, 1).fillCircle(0, 0, 8).lineStyle(3, 0xffffff, 1);
      tick.beginPath().moveTo(-4, 0).lineTo(-1, 3).lineTo(4, -3).strokePath();
      box.add(tick);
      ticks.push(tick);
    });
    const patience = this.add.graphics();
    const frame = this.add.graphics().setVisible(false);
    frame.lineStyle(4, 0xffd23f, 1).strokeRoundedRect(0, 0, ORDER_W, ORDER_H, 14);
    box.add([patience, frame]);
    const hit = this.add.rectangle(ORDER_W / 2, ORDER_H / 2, ORDER_W, ORDER_H, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    hit.on('pointerup', () => this.tapOrder(o.id));
    box.add(hit);
    return { id: o.id, box, patience, frame, ticks };
  }

  private tapOrder(id: number): void {
    const s = this.c.session;
    if (s.phase !== 'playing' || s.half.role !== 'B') return;
    if (!this.armed) {
      if (halfPlateDish(s.half)) this.toast(tx('duo.serveHint'), PLATE_X, STATION_TOP - 30);
      return void sfx('reject');
    }
    this.armed = false;
    this.act({ kind: 'serve', orderId: id }, 'serve');
  }

  private syncTray(tray: readonly (string | null)[]): void {
    const b = this.c.session.half.role === 'B';
    tray.forEach((part, i) => {
      const u = this.trayUi[i];
      const x = TRAY_X + (i - (TRAY_SLOTS - 1) / 2) * TRAY_W;
      u.box.clear();
      u.box.fillStyle(part ? 0xf3e3c3 : 0x5b3a1c, part ? 1 : 0.6).fillRoundedRect(x - TRAY_W / 2 + 6, COUNTER_TOP + 8, TRAY_W - 12, COUNTER_H - 16, 10);
      if (part && b) u.box.lineStyle(3, 0x5ee07a, 1).strokeRoundedRect(x - TRAY_W / 2 + 6, COUNTER_TOP + 8, TRAY_W - 12, COUNTER_H - 16, 10);
      if (u.part !== part) {
        u.pic?.destroy();
        u.pic = part ? this.pic(x, SHELF_Y, `comp_${part}`, TRAY_W - 22, COUNTER_H - 22).setDepth(13) : null;
        if (u.pic) this.tweens.add({ targets: u.pic, scale: { from: u.pic.scale * 1.3, to: u.pic.scale }, duration: 180 });
        u.part = part;
      }
    });
  }

  private syncStations(): void {
    const h = this.c.session.half;
    for (const ui of this.stationUi) {
      const slots = h.stations[ui.st]!;
      ui.slots.forEach((u, i) => {
        const slot = slots[i];
        const top = SLOT_Y - SLOT_H / 2;
        u.box.clear();
        const fill = slot.phase === 'ready' ? 0x5ee07a : slot.phase === 'burnt' ? 0x3a2020 : slot.phase === 'cooking' ? 0xffb347 : 0x564670;
        u.box.fillStyle(fill, 0.95).fillRoundedRect(u.cx - u.w / 2, top, u.w, SLOT_H, 12);
        if (slot.phase === 'cooking') bar(u.box, u.cx, top + SLOT_H - 9, u.w - 16, 8, slot.t / component(slot.comp!).cookSec, 0xffffff);
        if (slot.phase === 'ready' && component(slot.comp!).burnSec) bar(u.box, u.cx, top + SLOT_H - 9, u.w - 16, 8, 1 - slot.t / component(slot.comp!).burnSec!, 0xff5d6c);
        if (u.comp !== slot.comp) {
          u.pic?.destroy();
          u.pic = slot.comp ? this.pic(u.cx, SLOT_Y - 6, `comp_${slot.comp}`, u.w - 20, SLOT_H - 22).setDepth(12) : null;
          u.comp = slot.comp;
        }
        u.pic?.setAlpha(slot.phase === 'burnt' ? 0.35 : 1);
      });
    }
  }

  /** B's own ready parts, on the counter left of the tray: tap one to put it on the plate. */
  private syncShelf(): void {
    const shelf = this.c.session.half.shelf;
    const parts = Object.keys(shelf).filter((p) => shelf[p] > 0).sort();
    const key = parts.map((p) => `${p}${shelf[p]}`).join(',');
    if (key === this.shelfKey) return;
    this.shelfKey = key;
    this.shelfLayer.removeAll(true);
    const trayL = TRAY_X - (TRAY_SLOTS * TRAY_W) / 2 - 10;
    const step = Math.min(96, (trayL - LEFT_X - 10) / Math.max(1, parts.length));
    parts.forEach((p, i) => {
      const x = LEFT_X + 10 + step / 2 + i * step;
      const pic = this.pic(x, SHELF_Y - 2, `comp_${p}`, step - 12, 56);
      const n = text(this, x + step / 2 - 14, SHELF_Y + 22, String(shelf[p]), 20, '#ffffff', true).setStroke('#2a1430', 6);
      const hit = this.add.rectangle(x, SHELF_Y, step - 4, COUNTER_H, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      hit.on('pointerup', () => {
        if (this.c.session.phase === 'playing') this.act({ kind: 'plate', comp: p }, 'flip');
      });
      this.shelfLayer.add([pic, n, hit]);
    });
  }

  private syncPlate(): void {
    const h = this.c.session.half;
    const ruined = halfPlateRuined(h);
    const dish = halfPlateDish(h);
    if (!dish) this.armed = false;
    this.plateHint!.setText(this.armed ? tx('duo.pickOrder') : dish ? tx('duo.serveHint') : ruined ? tx('contest.ruined') : '').setColor(ruined ? TXT.bad : TXT.gold);
    const key = `${h.plate.join(',')}|${ruined}|${this.armed}`;
    if (key === this.plateKey) return;
    this.plateKey = key;
    const layer = this.plateLayer!;
    layer.removeAll(true);
    this.emptyPlate!.setVisible(!dish && !ruined);
    if (dish) layer.add(contestImage(this, 0, -6, `dish_${dish.id}`, 290, 145) as unknown as Obj);
    else if (ruined) layer.add(contestImage(this, 0, -6, 'dish_mystery', 290, 145) as unknown as Obj);
    else {
      const n = h.plate.length;
      h.plate.forEach((c, i) => layer.add(contestImage(this, (i - (n - 1) / 2) * 44, -6 - i * 6, `comp_${c}`, 96, 72) as unknown as Obj));
    }
    if (this.armed) {
      const g = this.add.graphics();
      g.lineStyle(5, 0xffd23f, 1).strokeRoundedRect(-150, -75, 300, 150, 18);
      layer.add(g);
    }
  }

  // ---- overlays -------------------------------------------------------------------------------

  private syncOverlay(): void {
    const s = this.c.session;
    const key = s.phase === 'countdown' ? `cd${Math.ceil(s.countdown)}` : s.phase === 'paused' ? `p${Math.ceil(s.waitLeft)}` : s.phase === 'versionMismatch' ? 'v' : s.phase === 'replaced' ? 'r' : '';
    this.showOverlay(key);
  }

  private showOverlay(key: string): void {
    if (key === this.overlayKey) return;
    const was = this.overlayKey;
    this.overlayKey = key;
    this.overlay?.destroy();
    this.overlay = null;
    if (!key) {
      if (was.startsWith('cd')) {
        sfx('go');
        this.toast(tx('duo.go'), W / 2, H / 2 - 40, TXT.gold, 72);
      }
      return;
    }
    if (key === 'v') {
      this.overlay = versionOverlay(this);
      return;
    }
    const s = this.c.session;
    const c = this.add.container(0, 0).setDepth(500);
    c.add(this.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x120e24, key === 'end' ? 0.3 : 0.72).setOrigin(0).setInteractive());
    if (key.startsWith('cd')) {
      sfx('tick');
      const rows = duoDishes(this.round).map((d) => ({
        dish: { pic: `dish_${d.id}`, name: tx(`contest.dish.${d.id}`) },
        items: d.recipe.map((p) => ({ pic: `comp_${p}`, name: tx(`contest.part.${p}`) })),
      }));
      c.add(recipeCard(this, 880, H / 2, 680, H - 40, tx(`duo.roundName.${this.round}`), rows, (x, y, k, w, h) => contestImage(this, x, y, k, w, h)));
      c.add(text(this, 270, 210, String(Math.ceil(s.countdown)), 160, TXT.gold, true).setStroke('#2a1430', 14));
      c.add(text(this, 270, 340, tx(s.half.role === 'A' ? 'duo.roleA' : 'duo.roleB'), 28, '#ffffff', true).setWordWrapWidth(460).setAlign('center').setStroke('#2a1430', 6));
    } else if (key.startsWith('p')) {
      c.add(panel(this, W / 2, H / 2, 620, 260, COLORS.panel));
      c.add(text(this, W / 2, H / 2 - 40, tx('duo.pause.wait', { n: Math.ceil(s.waitLeft) }), 48, TXT.gold, true));
      c.add(text(this, W / 2, H / 2 + 40, tx('duo.pause.sub'), 24, TXT.soft));
    } else if (key === 'r') {
      // back from the background after the bot took this seat: nothing left to play here
      c.add(panel(this, W / 2, H / 2, 680, 320, COLORS.panel));
      c.add(text(this, W / 2, H / 2 - 80, tx('duo.replaced'), 44, TXT.gold, true));
      c.add(text(this, W / 2, H / 2 - 10, tx('duo.replacedSub'), 24, TXT.soft).setWordWrapWidth(600).setAlign('center'));
      c.add(button(this, W / 2, H / 2 + 90, tx('duo.home'), () => {
        this.c.link?.close();
        this.scene.start('Menu');
      }, { w: 260, h: 80, size: 32, fill: 0xffffff }));
    }
    this.overlay = c;
  }

  private toast(msg: string, x: number, y: number, color = '#ffffff', size = 26): void {
    const tt = text(this, x, y, msg, size, color, true).setStroke('#2a1430', 6).setDepth(400);
    this.tweens.add({ targets: tt, y: y - 40, alpha: 0, duration: 1100, onComplete: () => tt.destroy() });
  }
}
