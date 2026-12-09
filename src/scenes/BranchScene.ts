import Phaser from 'phaser';
import { sfx, unlockAudio } from '../audio';
import { BRANCHES, branchPart, isPart, itemArt, potItems, stationsFor, trayItems, type BranchId, type StationDef } from '../core/branch/data';
import { DRIFT_START_X } from '../core/branch/gimmicks';
import {
  abandonRound, addToPlate, binPlate, createKitchen, dishOfParts, flip, hold, load, outputOf, plateDish, plateRuined, roundStars, serve, take, tickKitchen, trash,
  PLATE_MAX, type Kitchen, type KitchenEvent, type Order,
} from '../core/branch/kitchen';
import { branchLevelSpec } from '../core/branch/levels';
import { seeBranchTip, setBranchStars, touchBranch } from '../core/branch/progress';
import { branchStats } from '../core/branch/upgrades';
import { branchSongFile } from '../core/branch/songs';
import { t, type TextKey } from '../i18n';
import { syncShop } from '../net/ranking';
import { playSong, stopMusic, musicJingle } from '../music';
import { getSave, updateSave } from '../saveStore';
import { branchImage, dropBranchArtWhenLeaving } from '../view/branchArt';
import { makeSource, type DropTarget } from '../view/drag';
import { H, W } from '../view/layout';
import { centerView, edges, FULL } from '../view/screen';
import { bar, burst, button, COLORS, panel, text, TXT } from '../view/ui';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

export interface BranchSceneData { branch: BranchId; level: number }

type Obj = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;

// ---- layout (1280×720 design) ----
const HUD_H = 64;
const CUST_Y = 205;
const BUBBLE_Y = 92;
const STATION_TOP = 300;
const STATION_L = 16;
const STATION_R = 880;
const PIC_Y = 380;
const SLOT_Y = 512;
const SLOT_R = 38;
const ITEM_Y = 640;
const ITEM_W = 84;
const BIN_X = 1226;
const PLATE_XY: [number, number][] = [[960, 392], [1150, 392], [960, 508], [1150, 508]];
const PLATE_R = 72;

const spotX = (spot: number, wave: boolean): number => (wave ? 120 + spot * 190 : 190 + spot * 260);

interface SlotView { st: StationDef; i: number; x: number; y: number; sig: string; pic: Obj | null; ring: Phaser.GameObjects.Graphics }
interface PlateView { x: number; y: number; sig: string; layer: Phaser.GameObjects.Container; steam: Phaser.GameObjects.Text }
interface OrderView { o: Order; c: Phaser.GameObjects.Container; who: Obj | null; mood: string; bubble: Phaser.GameObjects.Container; bubbleSig: string; patience: Phaser.GameObjects.Graphics; boat: Obj | null; leaving: boolean }

/** A branch kitchen: one level of one branch. */
export class BranchScene extends Phaser.Scene {
  private b: BranchId = 'beach';
  private level = 1;
  private k!: Kitchen;
  private slots: SlotView[] = [];
  private plates: PlateView[] = [];
  private orders = new Map<number, OrderView>();
  private hud!: { coins: Phaser.GameObjects.Text; time: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Graphics };
  private pauseLayer: Phaser.GameObjects.Container | null = null;
  private tipLayer: Phaser.GameObjects.GameObject[] | null = null;
  private finished = false;
  private startIn = 0;

  constructor() {
    super('Branch');
  }

  init(data: BranchSceneData): void {
    this.b = data.branch;
    this.level = Math.max(1, Math.floor(data.level || 1));
    this.slots = [];
    this.plates = [];
    this.orders = new Map();
    this.pauseLayer = null;
    this.tipLayer = null;
    this.finished = false;
  }

  create(): void {
    centerView(this);
    // a tap is a tap until the finger moves this far (then it is a drag)
    this.input.dragDistanceThreshold = 8;
    const spec = branchLevelSpec(this.b, this.level);
    this.k = createKitchen(spec, branchStats(getSave(), this.b), (Date.now() ^ (this.level * 7919)) >>> 0);
    updateSave((s) => touchBranch(s, this.b, Date.now()));
    playSong(branchSongFile(this.b));

    branchImage(this, W / 2, H / 2, `br_${this.b}_bg`, FULL.w, FULL.h);
    const shade = this.add.graphics();
    // a soft band behind the work area so the stations read over a busy background
    shade.fillStyle(0x1a1430, 0.35).fillRoundedRect(8, STATION_TOP - 8, W - 16, H - STATION_TOP + 4, 22);
    this.buildHud();
    this.buildStations();
    this.buildPlates();
    this.buildItems();
    this.buildBin();
    this.showTips(() => this.countIn());
  }

  // ---------------- building ----------------

  private buildHud(): void {
    const L = edges(this).left;
    const g = this.add.graphics().setDepth(50);
    g.fillStyle(COLORS.nightDeep, 0.85).fillRect(FULL.x, FULL.y, FULL.w, HUD_H - FULL.y);
    const pause = this.add.container(L + 44, HUD_H / 2).setDepth(51).setSize(80, 60);
    const pg = this.add.graphics();
    pg.fillStyle(0xffffff, 1).fillRoundedRect(-30, -24, 60, 48, 14);
    pg.fillStyle(COLORS.ink, 1).fillRect(-11, -12, 8, 24).fillRect(3, -12, 8, 24);
    pause.add(pg);
    pause.setInteractive({ useHandCursor: true }).on('pointerup', () => this.pause(t('game.paused')));
    const name = tx(`branch.name.${this.b}`);
    text(this, L + 96, HUD_H / 2, `${name} · ${t('game.levelLabel', { n: this.level })}`, 26, '#ffffff', true).setOrigin(0, 0.5).setDepth(51);
    const coins = text(this, 760, HUD_H / 2, '0', 30, TXT.gold, true).setDepth(52);
    const b = this.add.graphics().setDepth(51);
    const time = text(this, edges(this).right - 70, HUD_H / 2, '', 32, '#ffffff', true).setDepth(51);
    this.hud = { coins, time, bar: b };
  }

  private buildStations(): void {
    const used = stationsFor(this.b, this.k.spec.menu);
    const defs = BRANCHES[this.b].stations;
    const colW = (STATION_R - STATION_L) / defs.length;
    defs.forEach((st, si) => {
      const cx = STATION_L + colW * (si + 0.5);
      const on = used.has(st.id);
      const pic = branchImage(this, cx, PIC_Y, `br_${this.b}_station_${st.pic}`, colW - 14, 150);
      if (!on) (pic as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0.35);
      text(this, cx, STATION_TOP + 2, tx(`branch.station.${st.id}`), 17, on ? '#ffffff' : TXT.soft, true).setStroke('#2a1430', 5);
      if (!on) return;
      const step = Math.min(SLOT_R * 2 + 10, (colW - 8) / st.slots);
      for (let i = 0; i < st.slots; i++) {
        const x = cx + (i - (st.slots - 1) / 2) * step;
        const ring = this.add.graphics();
        const view: SlotView = { st, i, x, y: SLOT_Y, sig: '', pic: null, ring };
        this.slots.push(view);
        const zone = this.add.zone(x, SLOT_Y, SLOT_R * 2, SLOT_R * 2).setInteractive({ useHandCursor: true });
        if (st.kind === 'hold') {
          zone.on('pointerdown', () => this.holdDown(view));
          zone.on('pointerup', () => this.holdUp(view));
          zone.on('pointerout', () => this.holdUp(view));
          continue;
        }
        makeSource(this, zone, {
          ghost: (gx, gy) => this.ghostOf(this.slotPart(view) ?? '', gx, gy),
          canDrag: () => this.live() && this.slotPhase(view) === 'ready',
          targets: () => this.plateTargets(),
          onDrop: (tgt) => this.slotToPlate(view, Number(tgt.id.split(':')[1])),
          onTap: () => this.tapSlot(view),
        });
      }
    });
  }

  private buildPlates(): void {
    for (let i = 0; i < this.k.plates.length && i < PLATE_XY.length; i++) {
      const [x, y] = PLATE_XY[i];
      const g = this.add.graphics();
      g.fillStyle(0x2a1430, 0.35).fillEllipse(x + 4, y + 8, PLATE_R * 2, PLATE_R * 1.3);
      g.fillStyle(0xffffff, 1).fillEllipse(x, y, PLATE_R * 2, PLATE_R * 1.3);
      g.lineStyle(4, 0xd9d2f2, 1).strokeEllipse(x, y, PLATE_R * 1.5, PLATE_R * 0.95);
      const layer = this.add.container(x, y);
      const steam = text(this, x + PLATE_R - 10, y - PLATE_R * 0.55, '♨', 30, '#ffffff', true).setVisible(false);
      const view: PlateView = { x, y, sig: '', layer, steam };
      this.plates.push(view);
      const zone = this.add.zone(x, y, PLATE_R * 2, PLATE_R * 1.4).setInteractive({ useHandCursor: true });
      makeSource(this, zone, {
        ghost: (gx, gy) => this.plateGhost(i, gx, gy),
        canDrag: () => this.live() && this.k.plates[i].parts.length > 0,
        targets: () => [...this.orderTargets(), this.binTarget()],
        onDrop: (tgt) => this.dropPlate(i, tgt),
        onTap: () => this.tapPlate(i),
      });
    }
  }

  private buildItems(): void {
    const trays = trayItems(this.b);
    const pots = potItems(this.b);
    const all = [...trays.map((it) => ({ it, tray: true })), ...pots.map((it) => ({ it, tray: false }))];
    const span = BIN_X - 80 - 40;
    const step = Math.min(ITEM_W + 8, span / all.length);
    all.forEach(({ it, tray }, n) => {
      const x = 40 + step * (n + 0.5) + (tray ? 0 : 14);
      const g = this.add.graphics();
      g.fillStyle(tray ? 0xe9e4f7 : 0xffe9c4, 0.95).fillRoundedRect(x - step / 2 + 3, ITEM_Y - 46, step - 6, 92, 14);
      g.lineStyle(3, COLORS.ink, 0.5).strokeRoundedRect(x - step / 2 + 3, ITEM_Y - 46, step - 6, 92, 14);
      branchImage(this, x, ITEM_Y - 6, itemArt(this.b, it), step - 14, 70);
      text(this, x, ITEM_Y + 34, tx(`branch.part.${it}`), 13, '#2a1430', true).setWordWrapWidth(step - 6).setAlign('center');
      const zone = this.add.zone(x, ITEM_Y, step - 6, 92).setInteractive({ useHandCursor: true });
      makeSource(this, zone, {
        ghost: (gx, gy) => this.ghostOf(it, gx, gy),
        canDrag: () => this.live(),
        targets: () => [...this.slotTargets(it), ...(this.isPlatePart(it) ? this.plateTargets() : [])],
        onDrop: (tgt) => this.dropItem(it, tgt),
        onTap: () => this.tapItem(it),
      });
    });
  }

  private buildBin(): void {
    const g = this.add.graphics();
    g.fillStyle(0x4a4560, 1).fillRoundedRect(BIN_X - 40, ITEM_Y - 44, 80, 92, 12);
    g.fillStyle(0x625c7c, 1).fillRoundedRect(BIN_X - 46, ITEM_Y - 54, 92, 18, 8);
    text(this, BIN_X, ITEM_Y + 4, '🗑', 40, '#ffffff');
  }

  // ---------------- helpers ----------------

  private live(): boolean {
    return !this.finished && !this.pauseLayer && !this.tipLayer && this.startIn <= 0;
  }

  private slotOf(v: SlotView) {
    return this.k.stations[v.st.id][v.i];
  }

  private slotPhase(v: SlotView) {
    return this.slotOf(v).phase;
  }

  private slotPart(v: SlotView): string | null {
    return this.slotOf(v).part;
  }

  private isPlatePart(it: string): boolean {
    if (!isPart(this.b, it)) return false;
    const p = branchPart(this.b, it);
    return p.from === 'tray' || p.from === 'pot';
  }

  private ghostOf(item: string, x: number, y: number): Phaser.GameObjects.Image {
    const key = item && this.textures.exists(itemArt(this.b, item)) ? itemArt(this.b, item) : '__WHITE';
    const img = this.add.image(x, y, key);
    const s = Math.min(90 / img.width, 80 / img.height);
    return img.setScale(s);
  }

  private plateGhost(i: number, x: number, y: number): Phaser.GameObjects.Image {
    const dish = plateDish(this.k, i);
    const key = dish ? `br_${this.b}_dish_${dish}` : '';
    if (key && this.textures.exists(key)) {
      const img = this.add.image(x, y, key);
      return img.setScale(Math.min(130 / img.width, 110 / img.height));
    }
    return this.ghostOf(this.k.plates[i].parts[0] ?? '', x, y);
  }

  private slotTargets(item: string): DropTarget[] {
    return this.slots
      .filter((v) => this.slotPhase(v) === 'empty' && outputOf(this.k, v.st.id, item) !== null && v.st.kind !== 'fill' && v.st.kind !== 'hold')
      .map((v) => ({ id: `slot:${this.slots.indexOf(v)}`, bounds: () => new Phaser.Geom.Rectangle(v.x - SLOT_R, v.y - SLOT_R, SLOT_R * 2, SLOT_R * 2) }));
  }

  private plateTargets(): DropTarget[] {
    return this.plates.map((p, i) => ({ id: `plate:${i}`, bounds: () => new Phaser.Geom.Rectangle(p.x - PLATE_R, p.y - PLATE_R * 0.65, PLATE_R * 2, PLATE_R * 1.3) }));
  }

  private orderTargets(): DropTarget[] {
    return [...this.orders.values()].filter((v) => !v.leaving).map((v) => ({
      id: `order:${v.o.id}`,
      bounds: () => (v.c.active ? new Phaser.Geom.Rectangle(v.c.x - 90, BUBBLE_Y - 50, 180, CUST_Y + 110 - BUBBLE_Y + 50) : null),
    }));
  }

  private binTarget(): DropTarget {
    return { id: 'bin', bounds: () => new Phaser.Geom.Rectangle(BIN_X - 46, ITEM_Y - 54, 92, 104) };
  }

  /** The plate a part should go to: one it completes or fits, else any plate with room. */
  private bestPlate(part: string): number {
    const k = this.k;
    const fits = (i: number): boolean => {
      const parts = [...k.plates[i].parts, part];
      return k.spec.menu.some((d) => {
        const need = [...BRANCHES[this.b].dishes.find((x) => x.id === d)!.parts];
        return parts.every((p) => {
          const j = need.indexOf(p);
          if (j < 0) return false;
          need.splice(j, 1);
          return true;
        });
      });
    };
    const ok = (i: number): boolean => k.plates[i].parts.length < PLATE_MAX && !plateRuined(k, i);
    const order = k.plates.map((_, i) => i).filter(ok);
    return order.find((i) => k.plates[i].parts.length > 0 && fits(i)) ?? order.find((i) => k.plates[i].parts.length === 0) ?? -1;
  }

  // ---------------- actions ----------------

  private tapItem(it: string): void {
    if (!this.live()) return;
    const slot = this.slots.find((v) => this.slotPhase(v) === 'empty' && v.st.kind !== 'fill' && v.st.kind !== 'hold' && outputOf(this.k, v.st.id, it) !== null);
    if (slot) {
      this.loadSlot(slot, it);
      return;
    }
    if (this.isPlatePart(it)) {
      const p = this.bestPlate(it);
      if (p >= 0 && this.putOnPlate(p, it)) return;
    }
    sfx('reject');
  }

  private dropItem(it: string, tgt: DropTarget): boolean {
    if (!this.live()) return false;
    const [kind, n] = tgt.id.split(':');
    if (kind === 'slot') return this.loadSlot(this.slots[Number(n)], it);
    if (kind === 'plate') return this.putOnPlate(Number(n), it);
    return false;
  }

  private loadSlot(v: SlotView, input: string): boolean {
    if (!load(this.k, v.st.id, v.i, input)) {
      sfx('reject');
      return false;
    }
    sfx(v.st.kind === 'grill' ? 'sizzle' : 'tap');
    return true;
  }

  private putOnPlate(p: number, part: string): boolean {
    if (!addToPlate(this.k, p, part)) {
      sfx('reject');
      return false;
    }
    sfx('tap');
    if (plateRuined(this.k, p)) {
      sfx('angry');
      this.toast(tx('branch.hint.ruined'), TXT.bad, 560);
    }
    return true;
  }

  private tapSlot(v: SlotView): void {
    if (!this.live()) return;
    const ph = this.slotPhase(v);
    if (v.st.kind === 'fill' && ph === 'empty') {
      this.loadSlot(v, v.st.makes[v.i % v.st.makes.length]);
      return;
    }
    if (ph === 'needFlip') {
      flip(this.k, v.st.id, v.i);
      sfx('flip');
      return;
    }
    if (ph === 'burnt') {
      trash(this.k, v.st.id, v.i);
      sfx('trash');
      return;
    }
    if (ph === 'ready') {
      const part = this.slotPart(v)!;
      const p = this.bestPlate(part);
      if (p < 0 || !this.slotToPlate(v, p)) sfx('reject');
      return;
    }
    sfx('reject');
  }

  private slotToPlate(v: SlotView, p: number): boolean {
    if (!this.live()) return false;
    const part = this.slotPart(v);
    const plate = this.k.plates[p];
    if (!part || this.slotPhase(v) !== 'ready' || !plate || plate.parts.length >= PLATE_MAX || plateRuined(this.k, p)) return false;
    take(this.k, v.st.id, v.i);
    return this.putOnPlate(p, part);
  }

  private holdDown(v: SlotView): void {
    if (!this.live()) return;
    const ph = this.slotPhase(v);
    if (ph === 'ready') {
      this.tapSlot(v);
      return;
    }
    if (ph === 'empty') this.loadSlot(v, v.st.makes[v.i % v.st.makes.length]);
    else hold(this.k, v.st.id, v.i, true);
  }

  private holdUp(v: SlotView): void {
    const s = this.slotOf(v);
    if (s.phase === 'cooking' && s.held) {
      hold(this.k, v.st.id, v.i, false);
      sfx('reject');
    }
  }

  private tapPlate(i: number): void {
    if (!this.live()) return;
    if (plateRuined(this.k, i)) {
      binPlate(this.k, i);
      sfx('trash');
      return;
    }
    const dish = plateDish(this.k, i);
    if (!dish) {
      sfx('reject');
      return;
    }
    // the most impatient customer who wants it
    const want = [...this.k.orders].filter((o) => o.dishes.includes(dish) && this.orders.has(o.id)).sort((a, b) => a.patience - b.patience)[0];
    if (!want) {
      sfx('reject');
      return;
    }
    this.serveTo(i, want.id);
  }

  private dropPlate(i: number, tgt: DropTarget): boolean {
    if (!this.live()) return false;
    if (tgt.id === 'bin') {
      binPlate(this.k, i);
      sfx('trash');
      return true;
    }
    return this.serveTo(i, Number(tgt.id.split(':')[1]));
  }

  private serveTo(plate: number, orderId: number): boolean {
    const ev = serve(this.k, plate, orderId);
    if (ev.length === 0) {
      sfx('reject');
      const v = this.orders.get(orderId);
      if (v) this.tweens.add({ targets: v.c, x: v.c.x + 8, duration: 40, yoyo: true, repeat: 2 });
      return false;
    }
    this.handle(ev);
    return ev.some((e) => e.type === 'served');
  }

  // ---------------- the round ----------------

  private showTips(done: () => void): void {
    const save = getSave().branches[this.b];
    const used = stationsFor(this.b, this.k.spec.menu);
    const kinds = BRANCHES[this.b].stations.filter((s) => used.has(s.id) && !save.tips.includes(s.id));
    const first = !save.tips.includes('_gimmick');
    const list: { id: string; title: string; body: string }[] = [];
    if (first) list.push({ id: '_gimmick', title: tx(`branch.name.${this.b}`), body: `${tx(`branch.gimmick.${BRANCHES[this.b].gimmick}`)}\n${tx('branch.hint.drag')}` });
    for (const s of kinds) list.push({ id: s.id, title: tx('branch.tip.title', { station: tx(`branch.station.${s.id}`) }), body: tx(`branch.tip.${s.kind}`) });
    const next = (): void => {
      const tip = list.shift();
      if (!tip) {
        this.tipLayer = null;
        done();
        return;
      }
      const bg = this.add.graphics().setDepth(140);
      bg.fillStyle(0x000000, 0.6).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
      bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
      const card = panel(this, W / 2, 330, 860, 320, 0x3a1d2e).setDepth(141);
      const title = text(this, W / 2, 212, tip.title, 38, TXT.gold, true).setStroke('#2a1430', 8).setDepth(142);
      const body = text(this, W / 2, 320, tip.body, 26, '#ffffff', true).setWordWrapWidth(780).setAlign('center').setLineSpacing(8).setDepth(142);
      const ok = button(this, W / 2, 440, tx('branch.tip.ok'), () => {
        unlockAudio();
        sfx('tap');
        for (const o of this.tipLayer ?? []) o.destroy();
        updateSave((sv) => seeBranchTip(sv, this.b, tip.id));
        next();
      }, { w: 280, h: 72, size: 30, fill: COLORS.lettuce }).setDepth(142);
      this.tipLayer = [bg, card, title, body, ok];
    };
    if (list.length === 0) done();
    else next();
  }

  private countIn(): void {
    this.startIn = 1.2;
    const menu = this.k.spec.menu.map((d) => tx(`branch.dish.${d}`)).join(' · ');
    const go = text(this, W / 2, 300, `${tx('branch.rules.one', { n: this.k.target })}\n${menu}`, 36, TXT.gold, true)
      .setStroke('#2a1430', 10).setAlign('center').setWordWrapWidth(1000).setDepth(150);
    sfx('go');
    this.tweens.add({ targets: go, scale: { from: 0.7, to: 1 }, duration: 300, ease: 'Back.out' });
    this.tweens.add({ targets: go, alpha: 0, delay: 1600, duration: 400, onComplete: () => go.destroy() });
  }

  update(_t: number, dms: number): void {
    if (this.finished || this.pauseLayer || this.tipLayer) return;
    const dt = dms / 1000;
    if (this.startIn > 0) {
      this.startIn -= dt;
      this.draw();
      return;
    }
    this.handle(tickKitchen(this.k, dt));
    this.draw();
  }

  private handle(events: KitchenEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'arrive': this.addOrder(e.orderId); break;
        case 'paid':
          sfx('coin');
          this.float(e.orderId, `+${e.coins}`, TXT.gold);
          this.leave(e.orderId, true);
          break;
        case 'served': sfx('serve'); break;
        case 'left':
          sfx('angry');
          if (e.fine) this.float(e.orderId, tx('branch.fine', { n: e.fine }), TXT.bad);
          this.leave(e.orderId, false);
          break;
        case 'fine': sfx('reject'); this.float(e.orderId, tx('branch.fine', { n: e.coins }), TXT.bad); break;
        case 'hotTip': this.float(e.orderId, tx('branch.hot', { n: e.coins }), TXT.pink, -40); break;
        case 'course': sfx('coin'); this.float(e.orderId, `+${e.coins}`, TXT.gold); break;
        case 'bossFull': this.float(e.orderId, `+${e.coins}`, TXT.good, -40); this.leave(e.orderId, true); break;
        case 'bossHungry': sfx('angry'); break;
        case 'ready': sfx('ready'); break;
        case 'burnt': sfx('angry'); break;
        case 'waveSoon': this.toast(tx('branch.waveSoon'), TXT.gold, 300); break;
        case 'wave': this.cameras.main.shake(300, 0.004); this.toast(tx('branch.wave'), TXT.pink, 300); break;
        case 'end': this.finish(); break;
        default: break;
      }
    }
  }

  // ---------------- drawing ----------------

  private draw(): void {
    const k = this.k;
    this.hud.coins.setText(`${k.coins} / ${k.target}`);
    const left = Math.max(0, Math.ceil(k.seconds - k.time));
    this.hud.time.setText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`).setColor(left <= 10 ? TXT.bad : '#ffffff');
    this.hud.bar.clear();
    bar(this.hud.bar, 560, HUD_H / 2 + 20, 400, 8, Math.min(1, k.coins / Math.max(1, k.target)), COLORS.lettuce);
    for (const v of this.slots) this.drawSlot(v);
    this.plates.forEach((v, i) => this.drawPlate(v, i));
    for (const v of this.orders.values()) this.drawOrder(v);
  }

  private drawSlot(v: SlotView): void {
    const s = this.slotOf(v);
    const sig = `${s.part}|${s.phase}|${s.portions}`;
    const g = v.ring;
    g.clear();
    const fill = s.phase === 'burnt' ? 0x3a2a2a : s.phase === 'ready' ? 0xd8ffd8 : s.phase === 'needFlip' ? 0xfff0b0 : 0xf4f1ff;
    g.fillStyle(COLORS.ink, 0.5).fillCircle(v.x, v.y + 4, SLOT_R + 2);
    g.fillStyle(fill, 0.95).fillCircle(v.x, v.y, SLOT_R);
    const st = v.st;
    if (s.phase === 'cooking' || s.phase === 'needFlip' || s.phase === 'ready') {
      const total = st.cookSec * (this.k.stats.cookMult[st.id] ?? 1);
      const burn = st.burnSec === null ? null : st.burnSec * this.k.stats.burnMult;
      let frac = 0;
      let color: number = COLORS.lettuce;
      if (s.phase === 'cooking') frac = Math.min(1, s.t / total);
      else if (burn !== null && (st.kind === 'grill' || st.kind === 'oven')) {
        frac = Math.min(1, s.t / burn);
        color = COLORS.tomato;
      }
      if (frac > 0) {
        g.lineStyle(7, color, 1).beginPath();
        g.arc(v.x, v.y, SLOT_R - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        g.strokePath();
      }
    }
    if (sig === v.sig) return;
    v.sig = sig;
    v.pic?.destroy();
    v.pic = null;
    if (s.phase === 'empty') {
      if (st.kind === 'fill' || st.kind === 'hold') {
        v.pic = branchImage(this, v.x, v.y, itemArt(this.b, st.makes[v.i % st.makes.length]), SLOT_R * 1.5, SLOT_R * 1.5) as Obj;
        (v.pic as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0.35);
      }
      return;
    }
    const c = this.add.container(v.x, v.y);
    c.add(branchImage(this, 0, 0, itemArt(this.b, s.part!), SLOT_R * 1.7, SLOT_R * 1.7) as Obj);
    if (s.phase === 'burnt') c.add(text(this, 0, 0, '🔥', 34, '#ffffff'));
    if (s.phase === 'needFlip') {
      const arrow = text(this, 0, -SLOT_R - 8, '⟲', 34, TXT.gold, true).setStroke('#2a1430', 6);
      c.add(arrow);
      this.tweens.add({ targets: arrow, y: -SLOT_R - 16, duration: 300, yoyo: true, repeat: -1 });
    }
    if (st.kind === 'batch' && s.phase === 'ready') c.add(text(this, SLOT_R - 6, SLOT_R - 10, `×${s.portions}`, 20, '#ffffff', true).setStroke('#2a1430', 5));
    if (s.phase === 'ready' && st.kind !== 'shelf') this.tweens.add({ targets: c, scale: { from: 1.15, to: 1 }, duration: 200 });
    v.pic = c;
  }

  private drawPlate(v: PlateView, i: number): void {
    const p = this.k.plates[i];
    v.steam.setVisible(p.hotLeft !== null);
    if (p.hotLeft !== null) v.steam.setAlpha(0.6 + 0.4 * Math.sin(this.time.now / 150));
    const ruined = plateRuined(this.k, i);
    const sig = `${p.parts.join(',')}|${ruined}`;
    if (sig === v.sig) return;
    v.sig = sig;
    v.layer.removeAll(true);
    const dish = dishOfParts(this.k, p.parts);
    if (dish) {
      v.layer.add(branchImage(this, 0, -4, `br_${this.b}_dish_${dish}`, PLATE_R * 1.9, PLATE_R * 1.3) as Obj);
      burst(this, v.x, v.y, 8);
    } else {
      const n = p.parts.length;
      p.parts.forEach((part, j) => {
        const x = (j - (n - 1) / 2) * 34;
        v.layer.add(branchImage(this, x, -4 - j * 4, itemArt(this.b, part), 64, 56) as Obj);
      });
      if (ruined) v.layer.add(text(this, 0, 0, '✕', 64, TXT.bad, true).setStroke('#2a1430', 8));
    }
  }

  private moodKey(o: Order, mood: 'happy' | 'wait1' | 'wait2' | 'angry'): string {
    if (o.kind === 'critic') return `critic_${mood === 'happy' ? 'happy' : mood === 'angry' ? 'angry' : 'ok'}`;
    if (o.kind === 'boss') return `${o.who}_${mood === 'happy' ? 'happy' : mood === 'angry' ? 'angry' : 'ok'}`;
    return `${o.who}_${mood}`;
  }

  private orderX(o: Order): number {
    if (this.k.gimmick.kind === 'drift' && o.kind !== 'boss') return o.x;
    if (this.k.gimmick.kind === 'drift') return o.x;
    return spotX(o.spot, this.k.gimmick.kind === 'wave' && this.waveLayout());
  }

  /** The beach spreads its customers over six spots once the wave has come. */
  private waveLayout(): boolean {
    return this.k.orders.some((o) => o.spot >= 4) || [...this.orders.values()].some((v) => v.o.spot >= 4);
  }

  private addOrder(id: number): void {
    const o = this.k.orders.find((x) => x.id === id);
    if (!o) return;
    const drift = this.k.gimmick.kind === 'drift';
    const c = this.add.container(drift && o.kind !== 'boss' ? DRIFT_START_X : this.orderX(o), 0).setDepth(10);
    let boat: Obj | null = null;
    if (drift) {
      boat = branchImage(this, 0, CUST_Y + 66, `br_amphawa_boat_${o.id % 2 ? 'classic' : 'awning'}`, 230, 90) as Obj;
      c.add(boat);
    }
    const patience = this.add.graphics();
    const bubble = this.add.container(0, BUBBLE_Y);
    c.add([patience, bubble]);
    const v: OrderView = { o, c, who: null, mood: '', bubble, bubbleSig: '', patience, boat, leaving: false };
    this.orders.set(id, v);
    if (!drift || o.kind === 'boss') {
      c.setAlpha(0).setY(30);
      this.tweens.add({ targets: c, alpha: 1, y: 0, duration: 250 });
    }
    if (o.kind === 'critic') this.toast(t('tip.critic.title'), TXT.gold, 300);
  }

  private drawOrder(v: OrderView): void {
    if (v.leaving) return;
    const o = v.o;
    const frac = o.patience / o.patienceMax;
    const x = this.orderX(o);
    if (this.k.gimmick.kind === 'drift' && o.kind !== 'boss') v.c.x = x;
    else if (Math.abs(v.c.x - x) > 1) v.c.x += (x - v.c.x) * 0.2;
    const mood = this.k.gimmick.kind === 'drift' && o.kind !== 'boss' ? (o.x > 700 ? 'wait1' : o.x > 320 ? 'wait2' : 'angry') : frac > 0.6 ? 'wait1' : frac > 0.3 ? 'wait2' : 'angry';
    if (mood !== v.mood) {
      v.mood = mood;
      v.who?.destroy();
      v.who = branchImage(this, 0, CUST_Y, this.moodKey(o, mood), 150, 170) as Obj;
      v.c.addAt(v.who, v.boat ? 1 : 0);
    }
    const sig = o.dishes.join(',');
    if (sig !== v.bubbleSig) {
      v.bubbleSig = sig;
      v.bubble.removeAll(true);
      const n = o.dishes.length;
      const w = 20 + n * 74;
      const g = this.add.graphics();
      g.fillStyle(o.kind === 'critic' ? 0xffe08a : o.kind === 'boss' ? 0xffc0d0 : 0xffffff, 0.96).fillRoundedRect(-w / 2, -40, w, 80, 16);
      g.lineStyle(3, COLORS.ink, 0.6).strokeRoundedRect(-w / 2, -40, w, 80, 16);
      v.bubble.add(g);
      o.dishes.forEach((d, i) => v.bubble.add(branchImage(this, (i - (n - 1) / 2) * 74, -2, `br_${this.b}_dish_${d}`, 68, 64) as Obj));
      if (o.kind === 'boss' && o.coursesLeft > 0) v.bubble.add(text(this, w / 2 + 6, -30, `×${o.coursesLeft}`, 22, TXT.gold, true).setStroke('#2a1430', 5));
    }
    v.patience.clear();
    if (!(this.k.gimmick.kind === 'drift' && o.kind !== 'boss')) bar(v.patience, -60, BUBBLE_Y + 46, 120, 10, frac, frac > 0.3 ? COLORS.lettuce : COLORS.tomato);
  }

  private leave(id: number, happy: boolean): void {
    const v = this.orders.get(id);
    if (!v) return;
    v.leaving = true;
    v.bubble.setVisible(false);
    v.patience.clear();
    v.who?.destroy();
    v.who = branchImage(this, 0, CUST_Y, this.moodKey(v.o, happy ? 'happy' : 'angry'), 150, 170) as Obj;
    v.c.addAt(v.who, v.boat ? 1 : 0);
    if (happy) burst(this, v.c.x, CUST_Y - 40, 10);
    const drift = this.k.gimmick.kind === 'drift' && v.o.kind !== 'boss';
    this.tweens.add({
      targets: v.c, alpha: 0, delay: 450, duration: 350, ...(drift ? { x: v.c.x - 160 } : { y: 30 }),
      onComplete: () => { v.c.destroy(); this.orders.delete(id); },
    });
  }

  private float(orderId: number, msg: string, color: string, dy = 0): void {
    const v = this.orders.get(orderId);
    const x = v ? v.c.x : W / 2;
    const w = text(this, x, CUST_Y - 70 + dy, msg, 34, color, true).setStroke('#2a1430', 8).setDepth(60);
    this.tweens.add({ targets: w, y: w.y - 60, alpha: 0, duration: 1000, onComplete: () => w.destroy() });
  }

  private toast(msg: string, color: string, y: number): void {
    const w = text(this, W / 2, y, msg, 36, color, true).setStroke('#2a1430', 8).setDepth(80);
    this.tweens.add({ targets: w, alpha: 0, delay: 1300, duration: 500, onComplete: () => w.destroy() });
  }

  // ---------------- pause and the end ----------------

  /** Freezes the round; used by the pause button and when the app is backgrounded. */
  pause(title: string): void {
    if (this.finished || this.pauseLayer) return;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.6).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    const card = panel(this, W / 2, H / 2, 620, 400);
    const head = text(this, W / 2, H / 2 - 140, title, 48, '#ffffff', true);
    const resume = button(this, W / 2, H / 2 - 40, t('game.resume'), () => {
      this.pauseLayer?.destroy();
      this.pauseLayer = null;
    }, { w: 380, h: 84, size: 36, fill: COLORS.lettuce });
    const quit = button(this, W / 2, H / 2 + 70, tx('branch.pause.leave'), () => {
      abandonRound(this.k);
      this.go('BranchMap', { branch: this.b });
    }, { w: 380, h: 76, size: 30, fill: COLORS.tomato });
    const note = text(this, W / 2, H / 2 + 140, tx('branch.pause.leaveNote'), 20, TXT.soft);
    this.pauseLayer = this.add.container(0, 0, [bg, card, head, resume, quit, note]).setDepth(200);
  }

  private go(scene: string, data: object): void {
    dropBranchArtWhenLeaving(this, scene);
    this.scene.start(scene, data);
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    const k = this.k;
    const stars = roundStars(k);
    const coins = k.coins;
    updateSave((sv) => {
      const rec = setBranchStars(sv, this.b, this.level, stars);
      return { ...rec, coins: rec.coins + coins, syncPending: true };
    });
    void syncShop();
    stopMusic();
    if (!musicJingle(stars > 0 ? 'win' : 'end')) sfx(stars > 0 ? 'win' : 'lose');
    const items: Phaser.GameObjects.GameObject[] = [];
    const bg = this.add.graphics().setDepth(190);
    bg.fillStyle(0x000000, 0.55).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    items.push(bg, panel(this, W / 2, H / 2, 760, 500).setDepth(191));
    items.push(text(this, W / 2, H / 2 - 190, tx('branch.result.title', { name: tx(`branch.name.${this.b}`), n: this.level }), 40, TXT.gold, true).setDepth(192));
    for (let i = 0; i < 3; i++) {
      const s = this.add.image(W / 2 + (i - 1) * 110, H / 2 - 90, i < stars ? 'star_on' : 'star_off').setDisplaySize(96, 96).setDepth(192);
      if (i < stars) this.tweens.add({ targets: s, scale: { from: 0, to: s.scale }, delay: 200 + i * 250, duration: 300, ease: 'Back.out' });
      items.push(s);
    }
    items.push(text(this, W / 2, H / 2 + 10, `+${coins}  (${tx('branch.rules.one', { n: k.target })})`, 32, '#ffffff', true).setDepth(192));
    if (stars > 0) burst(this, W / 2, H / 2 - 90, 18);
    const y = H / 2 + 140;
    button(this, W / 2 - 240, y, tx('branch.result.map'), () => this.go('BranchMap', { branch: this.b }), { w: 210, h: 80, size: 30, fill: 0xffffff }).setDepth(192);
    button(this, W / 2, y, t('result.retry' as TextKey), () => this.scene.restart({ branch: this.b, level: this.level }), { w: 210, h: 80, size: 30, fill: COLORS.mustard }).setDepth(192);
    if (stars > 0) button(this, W / 2 + 240, y, t('result.next' as TextKey), () => this.scene.restart({ branch: this.b, level: this.level + 1 }), { w: 210, h: 80, size: 30, fill: COLORS.lettuce }).setDepth(192);
  }
}

