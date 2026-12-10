import Phaser from 'phaser';
import { sfx, unlockAudio } from '../audio';
import { CHEF_WALK_SEC, CONTEST_PRIZE, YES_CHEF_SEC } from '../core/contest/config';
import { COOK_STATIONS, COURSES, component, dishFor, roundChefs, type CookStation, type Course } from '../core/contest/menu';
import { activeMode, clearRound, eliminate, loseHat, playerStations, roundSeed, runOf, seeTip, startRound, withRun, type ContestMode, type ContestRun } from '../core/contest/progress';
import { castKey, castName } from '../core/contest/cast';
import { createRng } from '../core/rng';
import {
  createStage, plateAdd, plateClear, plateDish, plateRuined, serveTo, stageParts, startCook, takeCooked, tickStage, trashSlot,
  type StageEvent, type StageState,
} from '../core/contest/stage';
import { TEAMMATE_AT } from '../core/contest/teammates';
import { t, type TextKey } from '../i18n';
import { contestSong } from '../core/contest/songs';
import { playSong, setMusicTempo, stopMusic } from '../music';
import { getSave, updateSave } from '../saveStore';
import { CHEF_W, ChefView } from '../view/ChefView';
import { contestImage, queueContestArt } from '../view/contestArt';
import { recipeCard } from '../view/recipeCard';
import { partCells } from '../view/contestLayout';
import { H, W } from '../view/layout';
import { centerView, FULL } from '../view/screen';
import { bar, burst, button, COLORS, panel, text, TXT } from '../view/ui';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

/** m:ss.s */
export function clock(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`;
}

// layout (design 1280×720). Back: the cooks and the head chefs, standing behind one long counter that
// hides their lower half. The counter top is the pass (cooked parts wait there). Front: the four
// cook stations on the left, the plate on the right.
const RECIPE_Y = 72;
const RECIPE_H = 62;
/** Head chefs: full height, the counter hides them from the waist. */
const PERSON_Y = 352;
/** The cooks stand a little higher so their hands and tools show over the counter. */
const COOK_H = 330;
const COOK_Y = 294;
const COUNTER_TOP = 376;
const COUNTER_H = 72;
const SHELF_Y = COUNTER_TOP + COUNTER_H / 2;
const LEFT_X = 20;
const LEFT_W = 850;
const COL_W = LEFT_W / 4;
const STATION_TOP = 454;
const STATION_BOTTOM = 716;
const SLOT_Y = 494;
const SLOT_H = 70;
const PART_TOP = 536;
const PART_BOTTOM = 712;
const PLATE_L = 884;
const PLATE_R = 1262;
const PLATE_X = (PLATE_L + PLATE_R) / 2;
const PLATE_Y = 548;
const TOOL_Y = 668;
const PLAYER_X = 925;
const CHEF_SPOTS = [1045, 1140, 1235];
const HURRY = 0.3;

type Obj = Phaser.GameObjects.GameObject & { destroy(): void };
type Pic = Obj & Phaser.GameObjects.Components.Transform & Phaser.GameObjects.Components.Alpha & Phaser.GameObjects.Components.Depth & Phaser.GameObjects.Components.Visible;
interface SlotUi { box: Phaser.GameObjects.Graphics; pic: Pic | null; comp: string | null; cx: number; w: number }
interface CookUi { box: Phaser.GameObjects.Container; who: string; stations: CookStation[]; busy: boolean | null }
interface RecipeUi { dish: string; frame: Phaser.GameObjects.Graphics; ticks: Phaser.GameObjects.Graphics[]; x: number }

/**
 * The chef contest kitchen: three courses of one round, with a break between them. The cooks stand
 * behind the counter at their stations and put what they cook on the pass; the player drags parts
 * from the pass onto the plate in recipe order and hands the plate to the head chef who ordered it.
 */
export class ContestScene extends Phaser.Scene {
  private s!: StageState;
  private stage = 0;
  private roundMs = 0;
  private frozen = true;
  private pauseLayer: Phaser.GameObjects.Container | null = null;
  private chefs = new Map<number, ChefView>();
  private hurried = new Set<number>();
  private dyn: Obj[] = [];
  private back!: Phaser.GameObjects.Container;
  private hud!: { time: Phaser.GameObjects.Text; served: Phaser.GameObjects.Text; hats: Phaser.GameObjects.Container };
  private stationUi: { st: CookStation; slots: SlotUi[] }[] = [];
  private shelfUi = new Map<string, { n: Phaser.GameObjects.Text; pic: Pic }>();
  private recipes: RecipeUi[] = [];
  private emptyPlate!: Pic;
  private cooks: CookUi[] = [];
  private plateLayer!: Phaser.GameObjects.Container;
  private plateHint!: Phaser.GameObjects.Text;
  private plateKey = '';
  private wasRuined = false;
  private lastSec = 0;
  private bubbles: Phaser.GameObjects.Text[] = [];
  private mode: ContestMode = 'normal';

  constructor() {
    super('Contest');
  }

  preload(): void {
    queueContestArt(this);
  }

  create(): void {
    centerView(this);
    this.stage = 0;
    this.roundMs = 0;
    this.chefs.clear();
    this.pauseLayer = null;
    this.mode = activeMode(getSave().contest);
    this.setRun(startRound);
    // the pictures stay while moving between the contest screens; the hub frees them on the way out
    this.startStage();
  }

  /** The run being played (normal or All Star). */
  private run(): ContestRun {
    return runOf(getSave().contest, this.mode);
  }

  private setRun(f: (r: ContestRun) => ContestRun): void {
    updateSave((sv) => ({ ...sv, contest: withRun(sv.contest, this.mode, f(runOf(sv.contest, this.mode))) }));
  }

  /** In-play ms of this attempt at the round: the courses done plus the one being played. */
  private attemptMs(): number {
    return this.roundMs + (this.s?.elapsed ?? 0) * 1000;
  }

  /** Out: this round again (checkpoint), the attempt's time added to the run. */
  private knockOut(): void {
    const lost = this.attemptMs();
    this.setRun((r) => eliminate(r, lost));
  }

  private get course(): Course {
    return COURSES[this.stage];
  }

  private startStage(): void {
    for (const o of this.dyn) o.destroy();
    this.dyn = [];
    for (const c of this.chefs.values()) c.root.destroy();
    this.chefs.clear();
    this.hurried.clear();
    this.stationUi = [];
    this.shelfUi.clear();
    this.recipes = [];
    this.cooks = [];
    this.bubbles = [];
    this.plateKey = '';
    this.wasRuined = false;
    this.lastSec = -1;

    const c = this.run();
    const seed = roundSeed(c);
    const chefs = roundChefs(c.round, createRng(seed));
    this.s = createStage(c.round, this.course, chefs, playerStations(c), seed * 3 + this.stage, this.mode);
    this.build();
    this.frozen = true;
    // a how-to card for each station the player runs for the first time, then the countdown
    const seen = new Set(getSave().contest.tips);
    const order: string[] = ['plate', ...COOK_STATIONS];
    this.showTips(order.filter((st) => this.s.mine.includes(st as CookStation) && !seen.has(st)), () => this.countdown());
  }

  private add2<T extends Obj>(o: T): T {
    this.dyn.push(o);
    return o;
  }

  private pic(x: number, y: number, key: string, w: number, h: number): Pic {
    return this.add2(contestImage(this, x, y, key, w, h) as unknown as Pic);
  }

  private build(): void {
    const s = this.s;
    this.pic(W / 2, 360, castKey(this.mode, 'contest_bg'), FULL.w, 720).setDepth(-10);
    // in front of the counter: the shop's kitchen floor, the stations stand on it like the shop's counters
    const floorTop = COUNTER_TOP + COUNTER_H - 4;
    if (this.textures.exists('bg_kitchen')) {
      this.add2(this.add.image(FULL.x, floorTop, 'bg_kitchen').setOrigin(0).setDisplaySize(FULL.w, FULL.y + FULL.h - floorTop).setDepth(-9));
    }

    // HUD
    const hudBg = this.add2(this.add.graphics());
    hudBg.fillStyle(0x1b1028, 0.88).fillRect(FULL.x, 0, FULL.w, 64);
    this.add2(text(this, 20, 32, `${this.mode === 'allStar' ? 'All Star · ' : ''}${tx('contest.hud.round', { n: s.round })} · ${tx(`contest.course.${s.course}`)}`, 28, TXT.gold, true).setOrigin(0, 0.5));
    const time = this.add2(text(this, W / 2, 32, '', 36, '#ffffff', true));
    const served = this.add2(text(this, 900, 32, '', 28, TXT.good, true));
    const hats = this.add2(this.add.container(1050, 32));
    for (let i = 0; i < 3; i++) hats.add(contestImage(this, i * 44, 0, 'hat', 40, 40) as unknown as Obj);
    this.add2(button(this, 1236, 32, 'II', () => this.pause(t('game.paused')), { w: 84, h: 60, size: 26, fill: COLORS.indigo }));
    this.hud = { time, served, hats };

    this.buildRecipes();

    // the back row: everyone stands behind the counter, cut off at the counter's top
    this.back = this.add2(this.add.container(0, 0).setDepth(5));
    const cut = this.make.graphics({}, false);
    cut.fillRect(FULL.x, FULL.y, FULL.w, COUNTER_TOP + 8 - FULL.y);
    this.back.setMask(cut.createGeometryMask());
    this.add2(cut);
    COOK_STATIONS.forEach((st, i) => {
      if (s.mine.includes(st)) return;
      const x = LEFT_X + COL_W * (i + 0.5);
      this.cooks.push(this.cook(x, TEAMMATE_AT[st], [st], 520 + i * 70));
      this.bubbles.push(this.add2(this.bubble(x + 40, COOK_Y - 80)));
    });
    // the player: cooking when any of their stations is, else waiting at the plate
    this.cooks.push(this.cook(PLAYER_X, 'contest_player', COOK_STATIONS.filter((st) => s.mine.includes(st)), 600));
    this.bubbles.push(this.add2(this.bubble(PLAYER_X + 10, COOK_Y - 80)));

    this.buildCounter();
    COOK_STATIONS.forEach((st, i) => this.buildStation(st, LEFT_X + COL_W * i + 4, COL_W - 8));
    this.buildPlate();
    this.sync();
  }

  /** A cook in the back row; `sync` swaps in their cooking pose while one of `stations` is cooking. */
  private cook(x: number, who: string, stations: CookStation[], bobMs: number): CookUi {
    const box = this.add.container(x, COOK_Y);
    this.back.add(box);
    this.tweens.add({ targets: box, y: COOK_Y - 5, duration: bobMs, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const c: CookUi = { box, who, stations, busy: null };
    this.drawCook(c, false);
    return c;
  }

  private drawCook(c: CookUi, busy: boolean): void {
    if (c.busy === busy) return;
    c.busy = busy;
    c.box.removeAll(true);
    // an All Star cook falls back to their standing picture, then the normal cook (core/contest/cast)
    const key = busy && (this.mode === 'allStar' || this.textures.exists(`${c.who}_cook`)) ? `${c.who}_cook` : c.who;
    c.box.add(contestImage(this, 0, 0, castKey(this.mode, key), 150, COOK_H) as unknown as Obj);
  }

  /** Both dishes as picture cards: the dish, then its parts in order; ticks follow the plate. */
  private buildRecipes(): void {
    const cardW = (LEFT_W - 10) / 2;
    this.s.dishes.forEach((d, i) => {
      const x = LEFT_X + i * (cardW + 10);
      const g = this.add2(this.add.graphics().setDepth(30));
      g.fillStyle(0x1b1028, 0.82).fillRoundedRect(x, RECIPE_Y, cardW, RECIPE_H, 14);
      this.pic(x + 40, RECIPE_Y + RECIPE_H / 2, `dish_${d.id}`, 70, 56).setDepth(31);
      this.add2(text(this, x + 84, RECIPE_Y + 12, tx(`contest.dish.${d.id}`), 16, TXT.gold, true).setOrigin(0, 0.5).setDepth(31));
      const n = d.recipe.length;
      const step = Math.min(72, (cardW - 100) / n);
      const ticks: Phaser.GameObjects.Graphics[] = [];
      d.recipe.forEach((c, j) => {
        const cx = x + 84 + step / 2 + j * step;
        const cy = RECIPE_Y + 40;
        this.pic(cx, cy, `comp_${c}`, step - 16, 36).setDepth(31);
        if (j < n - 1) this.add2(text(this, cx + step / 2, cy, '›', 24, '#ffffff', true).setDepth(31));
        const tick = this.add2(this.add.graphics({ x: cx + step / 2 - 14, y: cy + 10 }).setDepth(32).setVisible(false));
        tick.fillStyle(0x2fbf5a, 1).fillCircle(0, 0, 10).lineStyle(3, 0xffffff, 1);
        tick.beginPath().moveTo(-5, 0).lineTo(-1, 4).lineTo(5, -4).strokePath();
        ticks.push(tick);
      });
      const frame = this.add2(this.add.graphics().setDepth(32));
      frame.lineStyle(4, 0xffd23f, 1).strokeRoundedRect(x, RECIPE_Y, cardW, RECIPE_H, 14).setVisible(false);
      this.recipes.push({ dish: d.id, frame, ticks, x });
    });
  }

  /** The long steel counter; its top on the left is the pass, holding what the cooks have made. */
  private buildCounter(): void {
    if (this.textures.exists('contest_counter')) {
      this.add2(this.add.image(W / 2, COUNTER_TOP, 'contest_counter').setOrigin(0.5, 0).setDisplaySize(FULL.w, COUNTER_H + 10).setDepth(10));
    } else {
      const g = this.add2(this.add.graphics().setDepth(10));
      g.fillStyle(0xbfc5d2, 1).fillRect(FULL.x, COUNTER_TOP, FULL.w, COUNTER_H);
      g.fillStyle(0xeef1f6, 1).fillRect(FULL.x, COUNTER_TOP, FULL.w, 8);
      g.fillStyle(0x7e8496, 1).fillRect(FULL.x, COUNTER_TOP + COUNTER_H - 8, FULL.w, 8);
      g.fillStyle(0xffffff, 0.18);
      for (let x = FULL.x + 40; x < FULL.x + FULL.w; x += 160) g.fillRect(x, COUNTER_TOP + 12, 26, COUNTER_H - 24);
    }
    const parts = [...stageParts(this.s)].filter((c) => component(c).station !== 'plate');
    const step = Math.min(120, (LEFT_W - 20) / parts.length);
    parts.forEach((p, i) => {
      const x = LEFT_X + 10 + step / 2 + i * step;
      const pic = this.pic(x, SHELF_Y - 2, `comp_${p}`, step - 18, 58).setDepth(11);
      const n = this.add2(text(this, x + step / 2 - 16, SHELF_Y + 22, '0', 22, '#ffffff', true).setStroke('#2a1430', 6).setDepth(12));
      this.shelfUi.set(p, { n, pic });
      this.dragSource(x, SHELF_Y, step - 4, COUNTER_H, p);
    });
  }

  private bubble(x: number, y: number): Phaser.GameObjects.Text {
    return text(this, x, y, tx('contest.yesChef'), 22, '#2a1430', true).setStroke('#2a1430', 0).setBackgroundColor('#ffffff').setPadding(10, 6, 10, 6).setDepth(40).setVisible(false);
  }

  /** One cook station in front of the counter: the player's (tap a part to cook it) or a teammate's (watch). */
  private buildStation(st: CookStation, x: number, w: number): void {
    const s = this.s;
    const mineSt = s.mine.includes(st);
    this.counterBlock(x, w, 'counter_steel', mineSt ? 0xffffff : 0xb8b0c8);
    const label = mineSt ? tx(`contest.station.${st}`) : tx('contest.teamCooks', { name: tx(castName(this.mode, 'tm', TEAMMATE_AT[st])) });
    this.add2(text(this, x + w / 2, STATION_TOP + 2, label, 17, mineSt ? TXT.gold : '#ffffff', true).setStroke('#2a1430', 0).setBackgroundColor('#1b1028').setPadding(10, 2, 10, 2).setDepth(13));
    const slots: SlotUi[] = [];
    const n = s.stations[st].length;
    const slotW = (w - 20 - (n - 1) * 8) / n;
    for (let i = 0; i < n; i++) {
      const cx = x + 10 + slotW / 2 + i * (slotW + 8);
      slots.push({ box: this.add2(this.add.graphics().setDepth(11)), pic: null, comp: null, cx, w: slotW });
      if (!mineSt) continue;
      const hit = this.add2(this.add.rectangle(cx, SLOT_Y, slotW, SLOT_H, 0xffffff, 0.001).setInteractive({ useHandCursor: true }).setDepth(14));
      hit.on('pointerup', () => this.tapSlot(st, i));
    }
    this.stationUi.push({ st, slots });
    if (!mineSt) {
      this.pic(x + w / 2, (PART_TOP + PART_BOTTOM) / 2, `station_${st}`, w - 30, PART_BOTTOM - PART_TOP - 20).setDepth(10);
      return;
    }
    // the raw parts this station makes today: tap one to start cooking it
    const parts = [...stageParts(s)].filter((c) => component(c).station === st);
    const cells = partCells(parts.length, x, w, PART_TOP, PART_BOTTOM);
    parts.forEach((p, i) => {
      const c = cells[i];
      const g = this.add2(this.add.graphics().setDepth(10));
      g.fillStyle(0x2a1d3a, 0.22).fillRoundedRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, 10);
      this.pic(c.x, c.y, `comp_${p}`, c.w - 8, c.h - 8).setDepth(11);
      const hit = this.add2(this.add.rectangle(c.x, c.y, c.w, c.h, 0xffffff, 0.001).setInteractive({ useHandCursor: true }).setDepth(14));
      hit.on('pointerup', () => {
        if (this.frozen) return;
        if (startCook(this.s, st, p)) sfx('sizzle');
        else sfx('reject');
        this.sync();
      });
    });
  }

  /** A counter block on the floor, like the shop's (the shop's counter picture stretched by its rim). */
  private counterBlock(x: number, w: number, art: string, tint: number): void {
    const h = STATION_BOTTOM - STATION_TOP + 14;
    const y = STATION_TOP - 10;
    if (!this.textures.exists(art)) {
      this.add2(panel(this, x + w / 2, y + h / 2, w, h, 0x3b2c50).setDepth(9));
      return;
    }
    const k = 0.55;
    this.add2(this.add.nineslice(x + w / 2, y + h / 2, art, undefined, w / k, h / k, 56, 56, 48, 78).setScale(k).setTint(tint).setDepth(9));
  }

  /** The plate (drop parts on it, drag or tap a chef to serve), the plate garnishes and the bin. */
  private buildPlate(): void {
    this.counterBlock(PLATE_L, PLATE_R - PLATE_L, 'counter_wood', 0xffffff);
    // the empty plate; a finished or ruined dish comes with its own plate, so this one hides then
    this.emptyPlate = this.pic(PLATE_X, PLATE_Y, 'contest_plate', 300, 150).setDepth(10);
    this.plateLayer = this.add2(this.add.container(PLATE_X, PLATE_Y).setDepth(12));
    // the hint sits on the empty right end of the counter, above the plate
    this.plateHint = this.add2(text(this, PLATE_X, SHELF_Y, '', 22, TXT.gold, true).setStroke('#2a1430', 6).setWordWrapWidth(360).setAlign('center').setDepth(13));
    // the plate itself is dragged to a chef once it is a finished dish
    const hit = this.add2(this.add.rectangle(PLATE_X, PLATE_Y, 300, 150, 0xffffff, 0.001).setInteractive({ draggable: true, useHandCursor: true }).setDepth(14));
    let ghost: Pic | null = null;
    hit.on('dragstart', (p: Phaser.Input.Pointer) => {
      const d = plateDish(this.s);
      if (this.frozen || !d) return;
      ghost = this.pic(p.worldX, p.worldY, `dish_${d.id}`, 160, 90).setDepth(300).setAlpha(0.9);
    });
    hit.on('drag', (p: Phaser.Input.Pointer) => {
      if (!ghost) return;
      ghost.setPosition(p.worldX, p.worldY);
      // the chef the plate would go to grows and glows, so a crowded pass is easy to aim at
      const near = this.chefUnder(p.worldX, p.worldY);
      for (const [id, v] of this.chefs) v.hover(id === near);
    });
    hit.on('dragend', (p: Phaser.Input.Pointer) => {
      if (!ghost) return;
      ghost.destroy();
      ghost = null;
      for (const v of this.chefs.values()) v.hover(false);
      const near = this.chefUnder(p.worldX, p.worldY);
      if (near !== null) this.tapChef(near);
    });

    const garnish = [...stageParts(this.s)].filter((c) => component(c).station === 'plate');
    garnish.forEach((g, i) => {
      const x = PLATE_L + 70 + i * 120;
      const bg = this.add2(this.add.graphics().setDepth(10));
      bg.fillStyle(0xffffff, 0.1).fillRoundedRect(x - 52, TOOL_Y - 40, 104, 80, 12);
      this.pic(x, TOOL_Y, `comp_${g}`, 90, 66).setDepth(11);
      this.dragSource(x, TOOL_Y, 104, 80, g);
    });
    this.add2(button(this, PLATE_R - 72, TOOL_Y, tx('contest.clearPlate'), () => {
      if (this.frozen || this.s.plate.length === 0) return;
      plateClear(this.s);
      sfx('trash');
      this.sync();
    }, { w: 124, h: 80, size: 26, fill: COLORS.tomato }).setDepth(14));
  }

  /** The ticket of the chef nearest to a dragged plate at (x, y), or null when it is not over any. */
  private chefUnder(x: number, y: number): number | null {
    if (y > COUNTER_TOP + 30) return null;
    let best: number | null = null;
    let dist = CHEF_W / 2 + 10;
    for (const [id, v] of this.chefs) {
      const d = Math.abs(v.root.x - x);
      if (d < dist) { dist = d; best = id; }
    }
    return best;
  }

  /** A part that is dragged onto the plate (from the pass, or a garnish from the plate station). */
  private dragSource(x: number, y: number, w: number, h: number, part: string): void {
    const hit = this.add2(this.add.rectangle(x, y, w, h, 0xffffff, 0.001).setInteractive({ draggable: true, useHandCursor: true }).setDepth(15));
    let ghost: Pic | null = null;
    let moved = false;
    hit.on('dragstart', (p: Phaser.Input.Pointer) => {
      if (this.frozen) return;
      const garnish = component(part).station === 'plate';
      if (!garnish && (this.s.shelf[part] ?? 0) <= 0) {
        sfx('reject');
        return;
      }
      moved = false;
      ghost = this.pic(p.worldX, p.worldY, `comp_${part}`, 90, 70).setDepth(300);
      sfx('tap');
    });
    hit.on('drag', (p: Phaser.Input.Pointer) => {
      if (!ghost) return;
      ghost.setPosition(p.worldX, p.worldY);
      moved = true;
    });
    hit.on('dragend', (p: Phaser.Input.Pointer) => {
      if (!ghost) return;
      ghost.destroy();
      ghost = null;
      const onPlate = p.worldX > PLATE_L && p.worldX < PLATE_R && p.worldY > STATION_TOP - 20 && p.worldY < TOOL_Y - 30;
      if (onPlate && plateAdd(this.s, part)) sfx('flip');
      else if (!moved) this.toast(tx('contest.dragHint'), x, y - 60);
      this.sync();
    });
  }

  private tapSlot(st: CookStation, i: number): void {
    if (this.frozen) return;
    const slot = this.s.stations[st][i];
    if (slot.phase === 'burnt' && trashSlot(this.s, st, i)) sfx('trash');
    else if (slot.phase === 'ready' && takeCooked(this.s, st, i)) sfx('tap');
    else sfx('reject');
    this.sync();
  }

  private tapChef(id: number): void {
    if (this.frozen) return;
    if (!plateDish(this.s)) {
      sfx('reject');
      return;
    }
    this.handle(serveTo(this.s, id));
    this.sync();
  }

  /** How-to cards, one per new station, each pointing at its station; then `done`. */
  private showTips(list: string[], done: () => void): void {
    const st = list[0];
    if (!st) return done();
    const items: Obj[] = [];
    const bg = this.add.graphics().setDepth(140);
    bg.fillStyle(0x000000, 0.62).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    const ring = this.add.graphics().setDepth(141);
    const r = st === 'plate'
      ? new Phaser.Geom.Rectangle(PLATE_L - 6, COUNTER_TOP - 6, PLATE_R - PLATE_L + 12, STATION_BOTTOM - COUNTER_TOP + 8)
      : new Phaser.Geom.Rectangle(LEFT_X + COL_W * COOK_STATIONS.indexOf(st as CookStation) - 2, STATION_TOP - 10, COL_W + 4, STATION_BOTTOM - STATION_TOP + 12);
    ring.lineStyle(6, 0xffd23f, 1).strokeRoundedRect(r.x, r.y, r.width, r.height, 18);
    this.tweens.add({ targets: ring, alpha: 0.35, duration: 500, yoyo: true, repeat: -1 });
    const card = panel(this, W / 2, 230, 860, 300, 0x3a1d2e).setDepth(141);
    const title = text(this, W / 2, 120, tx('contest.tip.title', { station: tx(`contest.station.${st}`) }), 40, TXT.gold, true).setStroke('#2a1430', 8).setDepth(142);
    const body = text(this, W / 2 - 390, 160, tx(`contest.tip.${st}`), 24, '#ffffff', true).setOrigin(0, 0).setWordWrapWidth(780).setLineSpacing(10).setDepth(142);
    const ok = button(this, W / 2, 340, tx('contest.tip.ok'), () => {
      unlockAudio();
      sfx('tap');
      for (const o of items) o.destroy();
      updateSave((sv) => ({ ...sv, contest: seeTip(sv.contest, st) }));
      this.showTips(list.slice(1), done);
    }, { w: 300, h: 76, size: 30, fill: COLORS.lettuce }).setDepth(142);
    items.push(bg, ring, card, title, body, ok);
    for (const o of items) this.add2(o);
  }

  private countdown(): void {
    stopMusic();
    setMusicTempo(1);
    const go = text(this, W / 2, 300, `${tx(`contest.course.${this.course}`)}\n${tx('contest.start')}`, 64, TXT.gold, true)
      .setStroke('#2a1430', 10).setAlign('center').setDepth(150);
    this.add2(go);
    sfx('go');
    this.tweens.add({ targets: go, scale: { from: 0.6, to: 1 }, duration: 350, ease: 'Back.out' });
    this.time.delayedCall(1300, () => {
      go.destroy();
      this.frozen = false;
      playSong(contestSong({ screen: 'kitchen', mode: this.mode }));
    });
  }

  update(_t: number, deltaMs: number): void {
    if (this.frozen || this.pauseLayer) return;
    const dt = Math.min(0.1, deltaMs / 1000);
    this.handle(tickStage(this.s, dt));
    for (const [id, c] of this.chefs) {
      c.sync(dt, CHEF_WALK_SEC);
      const tk = c.ticket;
      if (tk.walkLeft <= 0 && tk.patienceMax > 0 && tk.patience / tk.patienceMax < HURRY && !this.hurried.has(id)) {
        this.hurried.add(id);
        c.shout(tx('contest.hurry'), TXT.bad);
        sfx('angry');
      }
    }
    // on the last hat the song speeds up and the clock ticks every second
    const sec = Math.floor(this.s.elapsed);
    if (this.s.hats === 1 && sec !== this.lastSec) {
      if (this.lastSec >= 0) setMusicTempo(1.12);
      this.lastSec = sec;
      sfx('tick');
      this.tweens.add({ targets: this.hud.hats, scale: { from: 1.2, to: 1 }, duration: 300 });
    }
    this.sync();
  }

  private handle(events: StageEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'chefIn': {
          const used = new Set([...this.chefs.values()].map((c) => c.root.getData('spot') as number));
          const spot = Math.max(0, CHEF_SPOTS.findIndex((_, i) => !used.has(i)));
          const v = new ChefView(this, e.ticket, CHEF_SPOTS[spot], PERSON_Y, () => this.tapChef(e.ticket.id), this.back, this.mode);
          v.root.setData('spot', spot);
          this.chefs.set(e.ticket.id, v);
          // the chef calls the order out once at the pass
          this.time.delayedCall(CHEF_WALK_SEC * 1000, () => { if (v.root.active) v.shout(tx('contest.order', { dish: tx(`contest.dish.${e.ticket.dish}`) })); });
          break;
        }
        case 'yesChef': {
          this.time.delayedCall(CHEF_WALK_SEC * 1000 + 500, () => {
            for (const b of this.bubbles) {
              b.setVisible(true);
              this.time.delayedCall(YES_CHEF_SEC * 1000, () => b.setVisible(false));
            }
          });
          break;
        }
        case 'served': {
          sfx('serve');
          const v = this.chefs.get(e.ticketId);
          if (v) burst(this, v.root.x, PERSON_Y - 120);
          v?.leave(null);
          this.chefs.delete(e.ticketId);
          break;
        }
        case 'mistake': {
          // remembered at once: closing the app after this counts as a loss
          { const at = this.attemptMs(); this.setRun((r) => loseHat(r, at)); }
          sfx('angry');
          this.cameras.main.shake(260, 0.01);
          this.redFlash();
          const hat = this.hud.hats.list[this.s.hats] as unknown as Pic | undefined;
          if (hat) this.tweens.add({ targets: hat, scale: { from: 1.8, to: 1 }, duration: 450, ease: 'Back.out' });
          const v = this.chefs.get(e.ticketId);
          if (e.reason === 'patience') {
            v?.leave(tx('contest.mistake.patience'));
            this.chefs.delete(e.ticketId);
          } else {
            v?.shout(tx('contest.mistake.wrongDish'), TXT.bad);
          }
          break;
        }
        case 'burnt': {
          if (!this.s.mine.includes(e.station)) break;
          sfx('reject');
          const slot = this.stationUi.find((u) => u.st === e.station)?.slots[e.slot];
          if (slot) this.toast(tx('contest.burntPop'), slot.cx, SLOT_Y - 30, TXT.bad);
          break;
        }
        case 'cookDone': if (this.s.mine.includes(e.station)) sfx('ready'); break;
        case 'cleared': this.stageCleared(); break;
        case 'out': this.out(e.reason); break;
      }
    }
  }

  private redFlash(): void {
    const g = this.add2(this.add.graphics().setDepth(120));
    g.fillStyle(0xff2030, 0.32).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    this.tweens.add({ targets: g, alpha: 0, duration: 500, onComplete: () => g.destroy() });
  }

  private toast(msg: string, x: number, y: number, color = '#ffffff'): void {
    const w = text(this, x, y, msg, 24, color, true).setStroke('#2a1430', 7).setDepth(160);
    this.tweens.add({ targets: w, y: y - 30, alpha: 0, delay: 700, duration: 500, onComplete: () => w.destroy() });
  }

  /** What is on the plate: the parts piled up, the finished dish, or a ruined mess. */
  private drawPlate(): void {
    const s = this.s;
    const ruined = plateRuined(s);
    const dish = plateDish(s);
    const key = `${s.plate.join(',')}|${ruined}`;
    if (key === this.plateKey) return;
    this.plateKey = key;
    this.plateLayer.removeAll(true);
    this.emptyPlate.setVisible(!dish && !ruined);
    if (dish) {
      this.plateLayer.add(contestImage(this, 0, -6, `dish_${dish.id}`, 290, 145) as unknown as Obj);
    } else if (ruined) {
      this.plateLayer.add(contestImage(this, 0, -6, 'dish_mystery', 290, 145) as unknown as Obj);
    } else {
      const n = s.plate.length;
      s.plate.forEach((c, i) => {
        const x = (i - (n - 1) / 2) * 44;
        const y = -6 - i * 6;
        this.plateLayer.add(contestImage(this, x, y, `comp_${c}`, 96, 72) as unknown as Obj);
      });
    }
    if (ruined && !this.wasRuined) {
      sfx('angry');
      this.tweens.add({ targets: this.plateLayer, x: { from: PLATE_X - 10, to: PLATE_X }, duration: 70, repeat: 4, yoyo: true });
    }
    this.wasRuined = ruined;
  }

  private sync(): void {
    const s = this.s;
    this.hud.time.setText(clock(s.elapsed)).setColor(s.hats === 1 ? TXT.bad : '#ffffff');
    this.hud.served.setText(tx('contest.hud.served', { n: s.served, q: s.quota }));
    this.hud.hats.list.forEach((h, i) => (h as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(i < s.hats ? 1 : 0.2));
    // recipe cards: the dish being plated gets a frame and ticks on its parts so far
    for (const r of this.recipes) {
      const d = s.dishes.find((x) => x.id === r.dish)!;
      const on = s.plate.length > 0 && s.plate.length <= d.recipe.length && s.plate.every((c, i) => c === d.recipe[i]);
      r.frame.setVisible(on);
      r.ticks.forEach((tk, i) => tk.setVisible(on && i < s.plate.length));
    }
    for (const [p, u] of this.shelfUi) {
      const n = s.shelf[p] ?? 0;
      u.n.setText(String(n)).setAlpha(n > 0 ? 1 : 0.5);
      u.pic.setAlpha(n > 0 ? 1 : 0.35);
    }
    for (const ui of this.stationUi) {
      const slots = s.stations[ui.st];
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
    for (const c of this.cooks) this.drawCook(c, c.stations.some((st) => s.stations[st].some((x) => x.phase === 'cooking')));
    this.drawPlate();
    this.plateHint.setText(plateDish(s) ? tx('contest.serveHint') : plateRuined(s) ? tx('contest.ruined') : '')
      .setColor(plateRuined(s) ? TXT.bad : TXT.gold);
  }

  private stageCleared(): void {
    this.frozen = true;
    stopMusic();
    sfx('win');
    this.roundMs += this.s.elapsed * 1000;
    const done = tx('contest.break.done', { course: tx(`contest.course.${this.course}`), time: clock(this.s.elapsed) });
    if (this.stage < COURSES.length - 1) {
      this.overlay(tx('contest.break.title'), `${done}\n${tx('contest.break.next', { course: tx(`contest.course.${COURSES[this.stage + 1]}`) })}`, tx('contest.go'), () => {
        this.stage += 1;
        this.startStage();
      });
      return;
    }
    const c = this.run();
    const runMs = c.runMs + this.roundMs;
    const r = clearRound(c, this.roundMs, Date.now() >>> 0, CONTEST_PRIZE[this.mode]);
    updateSave((sv) => ({ ...sv, coins: sv.coins + r.prize, contest: withRun(sv.contest, this.mode, r.contest), syncPending: r.won ? true : sv.syncPending }));
    this.time.delayedCall(900, () => {
      if (r.won) this.scene.start('Cutscene', { id: this.mode === 'allStar' ? 'as_champion' : 'champion', vars: { time: clock(runMs / 1000) }, next: { scene: 'ContestHub', data: { result: 'won', runMs, prize: r.prize } } });
      else this.scene.start('ContestHub', { result: 'cleared', runMs });
    });
  }

  private out(reason: 'hats'): void {
    this.frozen = true;
    stopMusic();
    sfx('lose');
    this.redFlash();
    this.knockOut();
    const msg = text(this, W / 2, 300, `${tx(`contest.out.${reason}`)}\n${tx('contest.out.title')}`, 56, TXT.bad, true)
      .setStroke('#2a1430', 10).setAlign('center').setDepth(150);
    this.add2(msg);
    this.time.delayedCall(1800, () => this.scene.start('ContestHub', { result: 'out' }));
  }

  private overlay(title: string, body: string, label: string, onGo: () => void): void {
    const bg = this.add2(this.add.graphics().setDepth(140));
    bg.fillStyle(0x000000, 0.6).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    this.add2(text(this, W / 2, 200, title, 64, TXT.gold, true).setStroke('#2a1430', 10).setDepth(141));
    this.add2(text(this, W / 2, 320, body, 32, '#ffffff', true).setAlign('center').setDepth(141));
    this.add2(button(this, W / 2, 470, label, () => { unlockAudio(); onGo(); }, { w: 360, h: 100, fill: COLORS.lettuce }).setDepth(141));
  }

  /** Freeze the stage. The blur handlers call this too; only the "leave" button here is a loss. */
  pause(title: string): void {
    if (this.frozen || this.pauseLayer) return;
    stopMusic();
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.55).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    // buttons on the left, this round's recipes on the right (v0.7.0): both chefs, every course, in plating order
    const X = 300;
    const head = text(this, X, 190, title, 56, '#ffffff', true).setStroke('#2a1430', 10);
    const resume = button(this, X, 320, t('game.resume'), () => this.resume(), { w: 380, h: 100, fill: COLORS.lettuce });
    const quit = button(this, X, 450, tx('contest.pause.leave'), () => {
      this.knockOut();
      this.scene.start('ContestHub', { result: 'out' });
    }, { w: 420, fill: 0xffffff });
    const note = text(this, X, 540, tx('contest.pause.leaveNote'), 22, '#ffffff').setWordWrapWidth(500).setAlign('center');
    const rows = COURSES.flatMap((course) => this.s.chefs.map((chef) => dishFor(chef, course, this.mode))).map((d) => ({
      items: d.recipe.map((p) => ({ pic: `comp_${p}`, name: tx(`contest.part.${p}`) })),
      dish: { pic: `dish_${d.id}`, name: tx(`contest.dish.${d.id}`) },
    }));
    const recipes = recipeCard(this, 900, H / 2, 700, H - 40, tx('contest.pause.recipes'), rows, (x, y, k, w, h) => contestImage(this, x, y, k, w, h));
    this.pauseLayer = this.add.container(0, 0, [bg, head, resume, quit, note, ...recipes]).setDepth(200);
  }

  private resume(): void {
    unlockAudio();
    this.pauseLayer?.destroy();
    this.pauseLayer = null;
    playSong(contestSong({ screen: 'kitchen', mode: this.mode }));
  }
}
