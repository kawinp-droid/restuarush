import Phaser from 'phaser';
import { sfx } from '../audio';
import { roundChefs } from '../core/contest/menu';
import { activeMode, allStarUnlocked, playerStations, restartRun, roundSeed, runOf, withRun, type ContestMode } from '../core/contest/progress';
import { castKey, castName } from '../core/contest/cast';
import { TEAMMATE_AT } from '../core/contest/teammates';
import { createRng } from '../core/rng';
import { t, type TextKey } from '../i18n';
import { contestSong } from '../core/contest/songs';
import { playSong } from '../music';
import { getSave, updateSave } from '../saveStore';
import type { CutsceneData } from './CutsceneScene';
import { contestImage, dropContestArtOnClose, queueContestArt } from '../view/contestArt';
import { W } from '../view/layout';
import { centerView, FULL } from '../view/screen';
import { burst, button, COLORS, nightBg, panel, text, TXT } from '../view/ui';
import { clock } from './ContestScene';
import { padlock } from './MenuScene';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

/** `runMs`: the whole winning run's time (shown on the champion screen). */
export interface ContestHubData { result?: 'cleared' | 'out' | 'won'; runMs?: number; prize?: number }

/** Between rounds: who runs the kitchen next, which stations are the player's, and the round's result. */
export class ContestHubScene extends Phaser.Scene {
  private data0: ContestHubData = {};

  constructor() {
    super('ContestHub');
  }

  init(data: ContestHubData): void {
    this.data0 = data ?? {};
  }

  preload(): void {
    queueContestArt(this);
  }

  private mode: ContestMode = 'normal';

  create(): void {
    centerView(this);
    this.mode = activeMode(getSave().contest);
    playSong(contestSong({ screen: 'hub', won: this.data0.result === 'won' }));
    if (this.mode === 'allStar') {
      // the All Star arena behind everything, dimmed
      contestImage(this, W / 2, 360, 'allstar_bg', FULL.w, 720);
      this.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x0b0820, 0.62).setOrigin(0);
    } else nightBg(this);
    if (this.data0.result === 'won') this.champion();
    else this.hub();
  }

  private hub(): void {
    const save = getSave().contest;
    const all = this.mode === 'allStar';
    const c = runOf(save, this.mode);
    const r = this.data0.result;
    this.modeSwitch();
    text(this, W / 2, 70, tx(all ? 'contest.as.title' : 'contest.title'), all ? 54 : 60, TXT.gold, true).setStroke('#2a1430', 10);
    text(this, W / 2, 128, tx('contest.hud.round', { n: c.round }), 34, '#ffffff', true);
    if (c.wins > 0 && c.bestMs) text(this, W / 2, 168, tx('contest.hub.best', { n: c.wins, time: clock(c.bestMs / 1000) }), 22, TXT.soft);
    else if (all) text(this, W / 2, 168, tx('contest.as.hubNote'), 22, TXT.soft);

    panel(this, W / 2, 400, 1000, 380, all ? 0x1c1a3a : COLORS.panel);
    // the round's two head chefs
    text(this, 330, 248, tx('contest.hub.chefs'), 24, TXT.soft, true);
    const chefs = roundChefs(c.round, createRng(roundSeed(c)));
    chefs.forEach((id, i) => {
      const x = 230 + i * 200;
      contestImage(this, x, 380, castKey(this.mode, `chef_${id}_idle`), 140, 190);
      text(this, x, 500, tx(castName(this.mode, 'chef', id)), 22, '#ffffff', true);
      text(this, x, 528, tx(castName(this.mode, 'chefFrom', id)), 16, TXT.soft);
    });
    // the player's stations, the newest one called out
    const mine = playerStations(c);
    const names = mine.map((st) => tx(`contest.station.${st}`)).join(' · ');
    text(this, 850, 270, tx('contest.hub.yourStations', { list: names }), 24, '#ffffff', true).setWordWrapWidth(460).setAlign('center');
    const newest = mine[mine.length - 1];
    const lead = c.round === 1 || newest === 'plate'
      ? tx('contest.hub.firstRound')
      : tx('contest.hub.newStation', { name: tx(castName(this.mode, 'tm', TEAMMATE_AT[newest])), station: tx(`contest.station.${newest}`) });
    text(this, 850, 340, lead, 24, TXT.gold, true).setWordWrapWidth(460).setAlign('center');
    text(this, 850, 420, tx('contest.hub.rules'), 20, TXT.soft).setWordWrapWidth(460).setAlign('center');
    const retry = r === 'out' || c.lostOnClose;
    const label = c.round === 1 && !c.introSeen ? 'contest.hub.enter' : retry ? 'contest.hub.retry' : 'contest.hub.start';
    // checkpoint (v0.7.0): a knock-out replays the round; the time so far keeps counting, or start the run over.
    // With a run under way the two sit side by side: start over on the left, this round on the right.
    const restart = c.round > 1 || c.runMs > 0;
    if (restart) {
      button(this, 708, 520, tx('contest.hub.restart'), () => this.confirmRestart(), { w: 250, h: 90, size: 22, fill: 0xffffff });
      button(this, 975, 520, tx(label, { n: c.round }), () => this.begin(), { w: 260, h: 90, size: label === 'contest.hub.retry' ? 28 : 36, fill: COLORS.lettuce });
    } else {
      button(this, 850, 520, tx(label, { n: c.round }), () => this.begin(), { w: 380, h: 90, size: 38, fill: COLORS.lettuce });
    }
    if (c.runMs > 0) text(this, 850, 466, tx('contest.hub.runTime', { time: clock(c.runMs / 1000) }), 20, TXT.gold, true);
    button(this, 120, 660, t('common.back'), () => { dropContestArtOnClose(this); this.scene.start('Menu'); }, { w: 180, h: 70, size: 30, fill: 0xffffff });
    if (all) {
      // both All Star cutscenes can be watched again
      button(this, 1040, 660, tx('contest.as.replayOpening'), () => this.replay('as_opening'), { w: 250, h: 64, size: 24, fill: 0xffd23f });
      if (c.wins > 0) button(this, 770, 660, tx('contest.as.replayChampion'), () => this.replay('as_champion'), { w: 250, h: 64, size: 24, fill: 0xffd23f });
    }

    if (r === 'cleared') {
      sfx('win');
      this.toast(tx('contest.hub.cleared', { n: c.round - 1 }), TXT.good);
    } else if (r === 'out') {
      sfx('lose');
      this.card(tx('contest.hub.outTitle'), tx('contest.hub.outBody', { n: c.round }));
    } else if (c.lostOnClose) {
      // the app was closed after a lost hat: say once why the run is back at round 1
      updateSave((s) => ({ ...s, contest: withRun(s.contest, this.mode, { ...runOf(s.contest, this.mode), lostOnClose: false }) }));
      sfx('lose');
      this.card(tx('contest.hub.outTitle'), tx('contest.hub.outClosed', { n: c.round }));
    }
  }

  /** "ปกติ" / "All Star" tabs at the top left; All Star stays locked until the first normal win. */
  private modeSwitch(): void {
    const save = getSave().contest;
    const open = allStarUnlocked(save);
    (['normal', 'allStar'] as const).forEach((m, i) => {
      const on = this.mode === m;
      const locked = m === 'allStar' && !open;
      const b = button(this, 110 + i * 160, 52, tx(`contest.as.mode.${m}`), () => {
        if (locked) return this.toast(tx('contest.as.locked'), TXT.soft);
        if (on) return;
        updateSave((s) => ({ ...s, contest: { ...s.contest, mode: m } }));
        this.scene.restart({});
      }, { w: 150, h: 60, size: 24, fill: locked ? COLORS.grey : on ? (m === 'allStar' ? 0xffd23f : 0xd6336c) : 0xffffff });
      if (!on) b.setAlpha(locked ? 0.7 : 0.85);
      if (locked) b.add(padlock(this, -56, -2).setScale(0.6));
      // the All Star badge (art request 16, set G) on its tab once open
      else if (m === 'allStar') b.add(contestImage(this, -58, 0, 'as_badge', 30, 30) as unknown as Phaser.GameObjects.GameObject);
    });
  }

  /** "เริ่มใหม่ตั้งแต่รอบ 1": asks first, since the run's time goes back to zero. */
  private confirmRestart(): void {
    const layer = this.add.container(0, 0).setDepth(100);
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.6).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    layer.add([bg, panel(this, W / 2, 360, 700, 320, 0x3a1d2e),
      text(this, W / 2, 310, tx('contest.hub.restartAsk'), 34, '#ffffff', true).setAlign('center'),
      button(this, W / 2 - 150, 440, tx('contest.hub.cancel'), () => layer.destroy(), { w: 240, h: 80, size: 30, fill: 0xffffff }),
      button(this, W / 2 + 150, 440, 'OK', () => {
        updateSave((s) => ({ ...s, contest: withRun(s.contest, this.mode, restartRun(runOf(s.contest, this.mode), Date.now() >>> 0)) }));
        this.scene.restart({});
      }, { w: 240, h: 80, fill: COLORS.lettuce })]);
  }

  /** Watch an All Star cutscene again, back to the hub after. */
  private replay(id: 'as_opening' | 'as_champion'): void {
    const run = runOf(getSave().contest, this.mode);
    const vars = id === 'as_opening' ? this.openingVars() : { time: clock((run.bestMs ?? 0) / 1000) };
    this.scene.start('Cutscene', { id, vars, next: { scene: 'ContestHub', data: {} } } satisfies CutsceneData);
  }

  private openingVars(): Record<string, string> {
    return { shop: getSave().shopName ?? tx('contest.you') };
  }

  /** Into the kitchen: the opening cutscene before the very first round 1, the elimination one before rounds 2–5. */
  private begin(): void {
    const all = this.mode === 'allStar';
    const c = runOf(getSave().contest, this.mode);
    const next = { scene: 'Contest' };
    if (c.round === 1 && !c.introSeen) {
      updateSave((s) => ({ ...s, contest: withRun(s.contest, this.mode, { ...runOf(s.contest, this.mode), introSeen: true }) }));
      this.scene.start('Cutscene', { id: all ? 'as_opening' : 'opening', vars: all ? this.openingVars() : undefined, next } satisfies CutsceneData);
      return;
    }
    if (c.round > 1) {
      const st = playerStations(c)[c.round - 1];
      if (st && st !== 'plate') {
        const tm = TEAMMATE_AT[st];
        const vars = { tm, name: tx(castName(this.mode, 'tm', tm)), station: tx(`contest.station.${st}`) };
        this.scene.start('Cutscene', { id: all ? 'as_elimination' : 'elimination', vars, next } satisfies CutsceneData);
        return;
      }
    }
    this.scene.start('Contest');
  }

  private toast(msg: string, color: string): void {
    const w = text(this, W / 2, 620, msg, 34, color, true).setStroke('#2a1430', 8).setDepth(50);
    this.tweens.add({ targets: w, alpha: 0, delay: 2200, duration: 600 });
  }

  private card(title: string, body: string): void {
    const layer = this.add.container(0, 0).setDepth(100);
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.6).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    layer.add([bg, panel(this, W / 2, 360, 640, 340, 0x3a1d2e),
      text(this, W / 2, 270, title, 60, TXT.bad, true).setStroke('#2a1430', 10),
      text(this, W / 2, 360, body, 30, '#ffffff', true),
      button(this, W / 2, 460, 'OK', () => layer.destroy(), { w: 220, h: 80, fill: COLORS.lettuce })]);
  }

  /** Round 5 won: trophy, frame, picture, title and the times. */
  private champion(): void {
    const all = this.mode === 'allStar';
    const c = runOf(getSave().contest, this.mode);
    sfx('win');
    text(this, W / 2, 70, tx(all ? 'contest.as.winTitle' : 'contest.win.title'), 56, TXT.gold, true).setStroke('#2a1430', 10);
    contestImage(this, 300, 360, castKey(this.mode, 'champion_frame'), 300, 360);
    contestImage(this, 640, 330, castKey(this.mode, 'trophy'), 200, 240);
    contestImage(this, 980, 300, castKey(this.mode, 'avatar_contest_champion'), 160, 160);
    text(this, 980, 410, tx(all ? 'contest.as.champion' : 'contest.champion'), 24, TXT.gold, true).setStroke('#2a1430', 6);
    if (this.data0.prize) {
      text(this, 980, 452, tx('contest.win.prize'), 22, '#ffffff', true);
      this.add.image(900, 496, 'coin').setDisplaySize(44, 44);
      text(this, 1000, 496, `+${this.data0.prize.toLocaleString('en-US')}`, 40, TXT.gold, true).setStroke('#2a1430', 8);
      this.time.delayedCall(600, () => sfx('coin'));
    }
    if (this.data0.runMs) text(this, 640, 492, tx('contest.win.time', { time: clock(this.data0.runMs / 1000) }), 32, '#ffffff', true);
    if (c.bestMs) text(this, 640, 528, tx('contest.win.best', { time: clock(c.bestMs / 1000) }), 24, TXT.gold, true);
    text(this, 640, 560, tx(all ? 'contest.as.rewards' : 'contest.win.rewards'), 22, TXT.soft).setWordWrapWidth(900).setAlign('center');
    text(this, 640, 596, tx('contest.win.again'), 20, TXT.soft);
    button(this, W / 2, 666, 'OK', () => this.scene.start('ContestHub', {}), { w: 260, h: 76, fill: COLORS.lettuce });
    for (let i = 0; i < 6; i++) this.time.delayedCall(i * 350, () => burst(this, 200 + Math.random() * 880, 120 + Math.random() * 300, 18));
  }
}
