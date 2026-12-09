import Phaser from 'phaser';
import { sfx, unlockAudio } from '../audio';
import { CHEF_WALK_SEC, YES_CHEF_SEC } from '../core/contest/config';
import { COURSES, component, roundChefs, type CookStation, type Course } from '../core/contest/menu';
import { clearRound, eliminate, playerStations, roundSeed, startRound } from '../core/contest/progress';
import { createRng } from '../core/rng';
import {
  createStage, plateAdd, plateClear, plateDish, serveTo, stageParts, startCook, takeCooked, tickStage, trashSlot,
  type StageEvent, type StageState,
} from '../core/contest/stage';
import { TEAMMATE_AT } from '../core/contest/teammates';
import { t, type TextKey } from '../i18n';
import { playMusic, stopMusic } from '../music';
import { getSave, updateSave } from '../saveStore';
import { ChefView } from '../view/ChefView';
import { contestImage, dropContestArt, queueContestArt } from '../view/contestArt';
import { W } from '../view/layout';
import { centerView, FULL } from '../view/screen';
import { bar, burst, button, COLORS, panel, text, TXT } from '../view/ui';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

/** m:ss.s */
export function clock(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`;
}

// layout (design 1280×720)
// left: teammates (back), the pass, the player's stations (front); right: head chefs, then the plate
const TEAM_Y = 195;
const CHEF_Y = 250;
const CHEF_SPOTS = [905, 1035, 1165];
const SHELF_Y = 330;
const LEFT_W = 850;
const STATION_TOP = 392;
const STATION_H = 318;
const SLOT_Y = 478;
const PART_Y = 630;
const PLATE_X = 1110;
const PLATE_PANEL_Y = 540;
const SIDE_X = 20;

type Obj = Phaser.GameObjects.GameObject & { destroy(): void };

/**
 * The chef contest kitchen: three courses of one round, with a break between them. Teammates cook
 * across the counter; the player's own stations are in front, the pass (shelf) above them, the plate
 * on the right. Head chefs walk in for every ticket; tap one to hand over a finished plate.
 */
export class ContestScene extends Phaser.Scene {
  private s!: StageState;
  private stage = 0;
  private roundMs = 0;
  private frozen = true;
  private pauseLayer: Phaser.GameObjects.Container | null = null;
  private chefs = new Map<number, ChefView>();
  private dyn: Obj[] = [];
  private hud!: { course: Phaser.GameObjects.Text; time: Phaser.GameObjects.Text; served: Phaser.GameObjects.Text; hats: Phaser.GameObjects.Container };
  private stationUi: { st: CookStation; slots: { box: Phaser.GameObjects.Graphics; label: Phaser.GameObjects.Text; x: number; w: number }[] }[] = [];
  private shelfUi = new Map<string, Phaser.GameObjects.Text>();
  private plateUi!: { list: Phaser.GameObjects.Text; hint: Phaser.GameObjects.Text };
  private recipeTxt!: Phaser.GameObjects.Text;
  private bubbles: Phaser.GameObjects.Text[] = [];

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
    updateSave((s) => ({ ...s, contest: startRound(s.contest) }));
    this.events.once('shutdown', () => dropContestArt(this));
    this.startStage();
  }

  private get course(): Course {
    return COURSES[this.stage];
  }

  private startStage(): void {
    for (const o of this.dyn) o.destroy();
    this.dyn = [];
    for (const c of this.chefs.values()) c.root.destroy();
    this.chefs.clear();
    this.stationUi = [];
    this.shelfUi.clear();
    this.bubbles = [];

    const c = getSave().contest;
    const seed = roundSeed(c);
    const chefs = roundChefs(c.round, createRng(seed));
    this.s = createStage(c.round, this.course, chefs, playerStations(c), seed * 3 + this.stage);
    this.build();
    this.frozen = true;
    this.countdown();
  }

  private add2<T extends Obj>(o: T): T {
    this.dyn.push(o);
    return o;
  }

  private build(): void {
    const s = this.s;
    const bg = contestImage(this, W / 2, 360, 'contest_bg', FULL.w, 720);
    bg.setDepth(-10);
    this.add2(bg as unknown as Obj);

    // HUD
    const hudBg = this.add2(this.add.graphics());
    hudBg.fillStyle(0x1b1028, 0.85).fillRect(FULL.x, 0, FULL.w, 64);
    const course = this.add2(text(this, 20, 32, `${tx('contest.hud.round', { n: s.round })} · ${tx(`contest.course.${s.course}`)}`, 28, TXT.gold, true).setOrigin(0, 0.5));
    const time = this.add2(text(this, W / 2, 32, '', 34, '#ffffff', true));
    const served = this.add2(text(this, 900, 32, '', 28, TXT.good, true));
    const hats = this.add2(this.add.container(1050, 32));
    for (let i = 0; i < 3; i++) hats.add(contestImage(this, i * 44, 0, 'hat', 40, 40) as unknown as Obj);
    const pauseBtn = this.add2(button(this, 1236, 32, 'II', () => this.pause(t('game.paused')), { w: 64, h: 52, size: 26, fill: COLORS.indigo }));
    void pauseBtn;
    this.hud = { course, time, served, hats };

    // recipe card
    this.recipeTxt = this.add2(text(this, 20, 94, '', 19, '#ffffff').setOrigin(0, 0.5));
    this.recipeTxt.setStroke('#2a1430', 5).setLineSpacing(4);

    // teammates across the counter, at the cook stations that are not the player's
    const theirs = (['protein', 'sauce', 'veg', 'pastry'] as const).filter((st) => !s.mine.includes(st));
    theirs.forEach((st, i) => {
      const x = 80 + i * 140;
      const tm = contestImage(this, x, TEAM_Y, TEAMMATE_AT[st], 84, 108) as unknown as Obj & Phaser.GameObjects.Components.Transform;
      this.add2(tm);
      this.tweens.add({ targets: tm, y: TEAM_Y - 5, duration: 600 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.add2(text(this, x, TEAM_Y + 64, tx(`contest.station.${st}`), 18, TXT.soft, true).setStroke('#2a1430', 4));
      this.bubbles.push(this.add2(this.bubble(x, TEAM_Y - 68)));
    });

    // the pass: every cooked part today's two dishes use, with how many are ready
    const counter = this.add2(this.add.graphics());
    counter.fillStyle(0xc9c3d6, 0.95).fillRoundedRect(SIDE_X, SHELF_Y - 48, LEFT_W, 96, 16);
    const parts = [...stageParts(s)].filter((c) => component(c).station !== 'plate');
    const step = Math.min(110, (LEFT_W - 20) / parts.length);
    parts.forEach((p, i) => {
      const x = SIDE_X + 10 + step / 2 + i * step;
      this.add2(contestImage(this, x, SHELF_Y - 6, `comp_${p}`, step - 10, 64) as unknown as Obj);
      const n = this.add2(text(this, x + step / 2 - 18, SHELF_Y + 30, '0', 24, '#ffffff', true).setStroke('#2a1430', 6));
      this.shelfUi.set(p, n);
      const hit = this.add2(this.add.rectangle(x, SHELF_Y, step - 4, 92, 0xffffff, 0.001).setInteractive({ useHandCursor: true }));
      hit.on('pointerup', () => this.tapPart(p));
    });

    // the player's own cook stations
    const mine = s.mine.filter((x): x is CookStation => x !== 'plate');
    if (mine.length === 0) {
      this.add2(text(this, SIDE_X + LEFT_W / 2, STATION_TOP + STATION_H / 2, tx('contest.teamHint'), 26, '#ffffff', true).setStroke('#2a1430', 6));
    }
    const sw = mine.length ? Math.min(260, LEFT_W / mine.length) : 0;
    mine.forEach((st, i) => this.buildStation(st, SIDE_X + i * sw, sw - 10));

    // the player, by the plate
    this.add2(contestImage(this, 900, 630, 'contest_player', 80, 130) as unknown as Obj);
    this.bubbles.push(this.add2(this.bubble(900, 540)));

    // the plate
    this.add2(panel(this, PLATE_X, PLATE_PANEL_Y, 320, 330, 0x2a1d3a));
    this.add2(contestImage(this, PLATE_X, 435, 'contest_plate', 230, 100) as unknown as Obj);
    const list = this.add2(text(this, PLATE_X, 470, '', 18, '#ffffff', true));
    list.setWordWrapWidth(290).setAlign('center').setStroke('#2a1430', 5);
    const hint = this.add2(text(this, PLATE_X, 515, '', 19, TXT.gold, true).setWordWrapWidth(290).setAlign('center'));
    this.plateUi = { list, hint };
    const garnish = [...stageParts(s)].filter((c) => component(c).station === 'plate');
    garnish.forEach((g, i) => {
      const x = PLATE_X - 70 + i * 140;
      this.add2(contestImage(this, x, 580, `comp_${g}`, 124, 62) as unknown as Obj);
      const hit = this.add2(this.add.rectangle(x, 580, 132, 76, 0xffffff, 0.001).setInteractive({ useHandCursor: true }));
      hit.on('pointerup', () => this.tapPart(g));
    });
    this.add2(button(this, PLATE_X, 664, tx('contest.clearPlate'), () => { plateClear(this.s); sfx('trash'); this.sync(); }, { w: 200, h: 58, size: 26, fill: COLORS.tomato }));

    this.sync();
  }

  private bubble(x: number, y: number): Phaser.GameObjects.Text {
    return text(this, x, y, tx('contest.yesChef'), 22, '#2a1430', true).setStroke('#2a1430', 0).setBackgroundColor('#ffffff').setPadding(10, 6, 10, 6).setDepth(40).setVisible(false);
  }

  private buildStation(st: CookStation, x: number, w: number): void {
    const s = this.s;
    this.add2(panel(this, x + w / 2, STATION_TOP + STATION_H / 2, w, STATION_H, 0x3b2c50));
    this.add2(text(this, x + w / 2, STATION_TOP + 26, tx(`contest.station.${st}`), 22, TXT.gold, true));
    const slots: { box: Phaser.GameObjects.Graphics; label: Phaser.GameObjects.Text; x: number; w: number }[] = [];
    const n = s.stations[st].length;
    const slotW = (w - 24 - (n - 1) * 8) / n;
    for (let i = 0; i < n; i++) {
      const sx = x + 12 + i * (slotW + 8);
      const box = this.add2(this.add.graphics());
      const label = this.add2(text(this, sx + slotW / 2, SLOT_Y, '', 18, '#ffffff', true).setWordWrapWidth(slotW - 6).setAlign('center'));
      const hit = this.add2(this.add.rectangle(sx + slotW / 2, SLOT_Y, slotW, 96, 0xffffff, 0.001).setInteractive({ useHandCursor: true }));
      hit.on('pointerup', () => this.tapSlot(st, i));
      slots.push({ box, label, x: sx, w: slotW });
    }
    this.stationUi.push({ st, slots });
    // the raw parts this station makes today: tap one to start cooking it
    const parts = [...stageParts(s)].filter((c) => component(c).station === st);
    const bw = (w - 16) / Math.max(1, parts.length);
    parts.forEach((p, i) => {
      const bx = x + 8 + i * bw + bw / 2;
      this.add2(contestImage(this, bx, PART_Y, `comp_${p}`, bw - 8, 88) as unknown as Obj);
      const hit = this.add2(this.add.rectangle(bx, PART_Y, bw - 4, 100, 0xffffff, 0.001).setInteractive({ useHandCursor: true }));
      hit.on('pointerup', () => {
        if (this.frozen) return;
        if (startCook(this.s, st, p)) sfx('sizzle');
        else sfx('reject');
        this.sync();
      });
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

  private tapPart(p: string): void {
    if (this.frozen) return;
    if (plateAdd(this.s, p)) sfx('tap');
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

  private countdown(): void {
    stopMusic();
    const go = text(this, W / 2, 330, `${tx(`contest.course.${this.course}`)}\n${tx('contest.start')}`, 64, TXT.gold, true)
      .setStroke('#2a1430', 10).setAlign('center').setDepth(150);
    this.add2(go);
    sfx('go');
    this.tweens.add({ targets: go, scale: { from: 0.6, to: 1 }, duration: 350, ease: 'Back.out' });
    this.time.delayedCall(1300, () => {
      go.destroy();
      this.frozen = false;
      playMusic('kitchen');
    });
  }

  update(_t: number, deltaMs: number): void {
    if (this.frozen || this.pauseLayer) return;
    const dt = Math.min(0.1, deltaMs / 1000);
    this.handle(tickStage(this.s, dt));
    for (const c of this.chefs.values()) c.sync(dt, CHEF_WALK_SEC);
    this.sync();
  }

  private handle(events: StageEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'chefIn': {
          const used = new Set([...this.chefs.values()].map((c) => c.root.getData('spot') as number));
          const spot = CHEF_SPOTS.findIndex((_, i) => !used.has(i));
          const v = new ChefView(this, e.ticket, CHEF_SPOTS[Math.max(0, spot)], CHEF_Y, () => this.tapChef(e.ticket.id));
          v.root.setData('spot', Math.max(0, spot));
          this.chefs.set(e.ticket.id, v);
          break;
        }
        case 'yesChef': {
          this.time.delayedCall(CHEF_WALK_SEC * 1000, () => {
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
          if (v) burst(this, v.root.x, v.root.y - 60);
          v?.leave(null);
          this.chefs.delete(e.ticketId);
          break;
        }
        case 'mistake': {
          sfx('angry');
          this.cameras.main.shake(180, 0.006);
          const v = this.chefs.get(e.ticketId);
          if (e.reason === 'patience') {
            v?.leave(tx('contest.mistake.patience'));
            this.chefs.delete(e.ticketId);
          } else {
            this.flash(tx('contest.mistake.wrongDish'));
          }
          break;
        }
        case 'burnt': sfx('reject'); break;
        case 'cookDone': if (this.s.mine.includes(e.station)) sfx('ready'); break;
        case 'cleared': this.stageCleared(); break;
        case 'out': this.out(e.reason); break;
      }
    }
  }

  private flash(msg: string): void {
    const w = text(this, PLATE_X, 300, msg, 34, TXT.bad, true).setStroke('#2a1430', 8).setDepth(60);
    this.tweens.add({ targets: w, y: 260, alpha: 0, delay: 500, duration: 600, onComplete: () => w.destroy() });
  }

  private sync(): void {
    const s = this.s;
    this.hud.time.setText(clock(s.timeLeft)).setColor(s.timeLeft <= 20 ? TXT.bad : '#ffffff');
    this.hud.served.setText(tx('contest.hud.served', { n: s.served, q: s.quota }));
    this.hud.hats.list.forEach((h, i) => (h as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(i < s.hats ? 1 : 0.2));
    // recipe card: both dishes, the next part of the one being plated marked
    this.recipeTxt.setText(s.dishes.map((d) => {
      const on = s.plate.length > 0 && d.recipe.slice(0, s.plate.length).every((c, i) => c === s.plate[i]);
      const parts = d.recipe.map((c, i) => (on && i < s.plate.length ? `✓${tx(`contest.part.${c}`)}` : tx(`contest.part.${c}`)));
      return `${tx(`contest.dish.${d.id}`)}: ${parts.join(' → ')}`;
    }).join('\n'));
    for (const [p, label] of this.shelfUi) label.setText(String(s.shelf[p] ?? 0)).setAlpha((s.shelf[p] ?? 0) > 0 ? 1 : 0.45);
    for (const ui of this.stationUi) {
      const slots = s.stations[ui.st];
      ui.slots.forEach((u, i) => {
        const slot = slots[i];
        const { x: sx, w } = u;
        u.box.clear();
        const fill = slot.phase === 'ready' ? 0x5ee07a : slot.phase === 'burnt' ? 0x4a2a2a : slot.phase === 'cooking' ? 0xffb347 : 0x564670;
        u.box.fillStyle(fill, 0.95).fillRoundedRect(sx, SLOT_Y - 48, w, 96, 12);
        if (slot.phase === 'cooking') bar(u.box, sx + 8, SLOT_Y + 32, w - 16, 8, slot.t / component(slot.comp!).cookSec, 0xffffff);
        if (slot.phase === 'ready' && component(slot.comp!).burnSec) bar(u.box, sx + 8, SLOT_Y + 32, w - 16, 8, 1 - slot.t / component(slot.comp!).burnSec!, 0xff5d6c);
        u.label.setText(slot.comp ? (slot.phase === 'burnt' ? `${tx('contest.burnt')}\n${tx('contest.trash')}` : tx(`contest.part.${slot.comp}`)) : '');
      });
    }
    this.plateUi.list.setText(s.plate.map((c) => tx(`contest.part.${c}`)).join(' + '));
    this.plateUi.hint.setText(plateDish(s) ? tx('contest.serveHint') : '');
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
    const c = getSave().contest;
    const runMs = c.runMs + this.roundMs;
    const r = clearRound(c, this.roundMs, Date.now() >>> 0);
    updateSave((sv) => ({ ...sv, contest: r.contest, syncPending: r.won ? true : sv.syncPending }));
    this.time.delayedCall(900, () => {
      if (r.won) this.scene.start('Cutscene', { id: 'champion', vars: { time: clock(runMs / 1000) }, next: { scene: 'ContestHub', data: { result: 'won', runMs } } });
      else this.scene.start('ContestHub', { result: 'cleared', runMs });
    });
  }

  private out(reason: 'hats' | 'time'): void {
    this.frozen = true;
    stopMusic();
    sfx('lose');
    updateSave((sv) => ({ ...sv, contest: eliminate(sv.contest, Date.now() >>> 0) }));
    const msg = text(this, W / 2, 330, `${tx(reason === 'hats' ? 'contest.out.hats' : 'contest.out.time')}\n${tx('contest.out.title')}`, 56, TXT.bad, true)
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
    const head = text(this, W / 2, 190, title, 64, '#ffffff', true).setStroke('#2a1430', 10);
    const resume = button(this, W / 2, 330, t('game.resume'), () => this.resume(), { w: 380, h: 110, fill: COLORS.lettuce });
    const quit = button(this, W / 2, 470, tx('contest.pause.leave'), () => {
      updateSave((sv) => ({ ...sv, contest: eliminate(sv.contest, Date.now() >>> 0) }));
      this.scene.start('ContestHub', { result: 'out' });
    }, { w: 420, fill: 0xffffff });
    const note = text(this, W / 2, 560, tx('contest.pause.leaveNote'), 26, '#ffffff');
    this.pauseLayer = this.add.container(0, 0, [bg, head, resume, quit, note]).setDepth(200);
  }

  private resume(): void {
    unlockAudio();
    this.pauseLayer?.destroy();
    this.pauseLayer = null;
    playMusic('kitchen');
  }
}
