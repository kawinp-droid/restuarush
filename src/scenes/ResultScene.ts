import Phaser from 'phaser';
import { centerView } from '../view/screen';
import { playMusic } from '../music';
import { LEVEL_CAP } from '../core/config';
import { getLevelSpec } from '../core/levels';
import { targetFor, type BossKind } from '../core/boss';
import type { Stars } from '../core/types';
import { sfx } from '../audio';
import { getSave } from '../saveStore';
import { W } from '../view/layout';
import { burst, button, COLORS, nightBg, panel, text, TXT } from '../view/ui';
import { showLevelRules } from '../view/levelRules';
import { t, type TextKey } from '../i18n';
import type { FriendReward } from '../core/regulars';
import type { HelperSpot } from '../core/helpers';

export interface ResultData { mode?: 'challenge' | 'endless'; level: number; coins: number; stars: Stars; /** Daily missions this round finished. */ missionsDone?: number; /** Hearts reached with regulars this round. */ friendsUp?: FriendReward[]; /** What each hired helper did. */ helpers?: { spot: HelperSpot; done: number }[]; /** Helpers who ran out of stamina and take the next round off. */ tiredNext?: HelperSpot[]; /** Customers who walked out (costs the third star). */ lost?: number; /** A boss level the boss was not filled up on. */ bossHungry?: BossKind }

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  create(data: ResultData): void {
    playMusic('menu');
    centerView(this);
    const { coins } = data;
    // Display only: GameScene already saved this round when time ran out.
    const save = getSave();
    if (data.mode === 'endless') this.endless(coins);
    else this.challenge(data, save.coins);
    if (data.missionsDone) this.missionsBanner(data.missionsDone);
    if (data.friendsUp?.length) this.friendsBanner(data.friendsUp, data.missionsDone ? 58 : 30);
    if (data.helpers?.length) this.helpersLine(data.helpers, data.tiredNext ?? []);
  }

  /** Just above the buttons: what the hired helpers did, so the wage feels worth it. */
  private helpersLine(work: { spot: HelperSpot; done: number }[], tiredNext: HelperSpot[]): void {
    const list = work.map((h) => t(`result.helper.${h.spot}` as TextKey, { n: h.done }) + (tiredNext.includes(h.spot) ? ` ${t('result.helper.tired')}` : '')).join('  ·  ');
    text(this, W / 2, 528, t('result.helpers', { list }), 22, '#ffb3d9', true);
  }

  /** A regular reached a new heart: their name and the coins it paid (already added). */
  private friendsBanner(ups: FriendReward[], y: number): void {
    const line = ups.map((r) => t('result.friendUp', { name: t(`regular.${r.id}` as TextKey), coins: r.coins })).join('   ');
    const b = text(this, W / 2, y, line, 26, '#ff9ccc', true).setScale(0.3);
    this.tweens.add({ targets: b, scale: 1, duration: 300, delay: 700, ease: 'Back.Out' });
    this.time.delayedCall(700, () => sfx('coin'));
  }

  /** Above the panel: daily missions this round finished, to claim on the home screen. */
  private missionsBanner(n: number): void {
    const b = text(this, W / 2, 30, t('result.missionsDone', { n }), 28, '#ffd23f', true).setScale(0.3);
    this.tweens.add({ targets: b, scale: 1, duration: 300, delay: 500, ease: 'Back.Out' });
  }

  private challenge(data: ResultData, wallet: number): void {
    const { level, coins, stars } = data;
    const target = targetFor(getLevelSpec(level));
    const passed = stars > 0;

    nightBg(this, 360);
    panel(this, W / 2, 372, 1040, 620);
    text(this, W / 2, 112, t('result.level', { n: level }), 34, '#c9bdf0', true);
    text(this, W / 2, 178, t(passed ? 'result.passed' : 'result.failed'), 72, passed ? '#5ee07a' : '#ff7eb6', true);

    for (let i = 0; i < 3; i++) {
      const img = this.add.image(W / 2 + (i - 1) * 140, 298, 'star_off').setDisplaySize(120, 120);
      if (i < stars) {
        this.time.delayedCall(350 + i * 300, () => {
          img.setTexture('star_on').setDisplaySize(120, 120);
          const sx = img.scaleX;
          img.setScale(0);
          this.tweens.add({ targets: img, scale: sx, duration: 300, ease: 'Back.Out' });
          burst(this, img.x, img.y, 14);
          sfx('coin');
        });
      }
    }

    this.add.image(W / 2 - 130, 400, 'coin').setDisplaySize(56, 56);
    text(this, W / 2 + 20, 400, t('result.earned', { n: coins }), 40, '#ffffff', true);
    text(this, W / 2, 452, t('result.goalTotal', { target, total: wallet }), 28, '#c9bdf0');
    if (data.bossHungry) text(this, W / 2, 490, t('result.bossHungry', { name: t(`boss.${data.bossHungry}` as TextKey) }), 24, TXT.pink);
    else if (!passed) text(this, W / 2, 490, t('result.keepCoins'), 24, '#c9bdf0');
    else if (stars < 3 && (data.lost ?? 0) > 0) text(this, W / 2, 490, t('result.lost', { n: data.lost ?? 0 }), 24, TXT.pink);

    const canNext = passed && (LEVEL_CAP === null || level < LEVEL_CAP);
    const row: [string, () => void, number][] = [];
    const play = (l: number) => showLevelRules(this, l, () => this.scene.start('Game', { mode: 'challenge', level: l }));
    if (canNext) row.push([t('result.next'), () => play(level + 1), COLORS.lettuce]);
    row.push([t('result.retry'), () => play(level), canNext ? 0xffffff : COLORS.tomato]);
    row.push([t('common.upgrades'), () => this.scene.start('Shop', { from: 'Result', level }), COLORS.mustard]);
    row.push([t('common.home'), () => this.scene.start('Menu'), 0xffffff]);
    const bw = 220, gap = 20;
    const x0 = W / 2 - ((row.length - 1) * (bw + gap)) / 2;
    row.forEach(([label, fn, fill], i) => button(this, x0 + i * (bw + gap), 596, label, fn, { w: bw, h: 84, size: 32, fill }));
  }

  /** Open-shop round summary: no stars, just this round, the best round and the running total. */
  private endless(coins: number): void {
    const { endless, coins: wallet } = getSave();
    nightBg(this, 360);
    panel(this, W / 2, 372, 1040, 620);
    text(this, W / 2, 112, t('result.round', { n: endless.rounds }), 34, '#c9bdf0', true);
    text(this, W / 2, 180, t('game.closed'), 72, '#ffd23f', true);
    const best = coins > 0 && coins >= endless.bestRound;
    this.add.image(W / 2 - 150, 300, 'coin').setDisplaySize(84, 84);
    const got = text(this, W / 2 + 30, 300, `+${coins}`, 76, '#ffffff', true);
    got.setScale(0.4);
    this.tweens.add({ targets: got, scale: 1, duration: 320, ease: 'Back.Out' });
    if (best) {
      text(this, W / 2, 378, t('result.record'), 34, '#5ee07a', true);
      this.time.delayedCall(300, () => { burst(this, W / 2, 300, 22); sfx('coin'); });
    }
    text(this, W / 2, 432, t('result.best', { best: endless.bestRound, total: endless.totalEarned }), 30, '#c9bdf0');
    text(this, W / 2, 478, t('result.wallet', { n: wallet }), 28, '#c9bdf0');
    const row: [string, () => void, number][] = [
      [t('result.again'), () => this.scene.start('Game', { mode: 'endless' }), COLORS.lettuce],
      [t('common.upgrades'), () => this.scene.start('Shop', { from: 'Menu' }), COLORS.mustard],
      [t('common.home'), () => this.scene.start('Menu'), 0xffffff],
    ];
    const bw = 260, gap = 24;
    const x0 = W / 2 - ((row.length - 1) * (bw + gap)) / 2;
    row.forEach(([label, fn, fill], i) => button(this, x0 + i * (bw + gap), 596, label, fn, { w: bw, h: 88, size: 34, fill }));
  }
}
