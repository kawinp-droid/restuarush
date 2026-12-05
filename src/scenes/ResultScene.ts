import Phaser from 'phaser';
import { centerView } from '../view/screen';
import { playMusic } from '../music';
import { LEVEL_CAP } from '../core/config';
import { getLevelSpec } from '../core/levels';
import type { Stars } from '../core/types';
import { sfx } from '../audio';
import { getSave } from '../saveStore';
import { W } from '../view/layout';
import { burst, button, COLORS, nightBg, panel, text } from '../view/ui';

export interface ResultData { mode?: 'challenge' | 'endless'; level: number; coins: number; stars: Stars }

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  create(data: ResultData): void {
    playMusic('menu');
    centerView(this);
    const { level, coins, stars } = data;
    // Display only: GameScene already saved this round when time ran out.
    const save = getSave();
    if (data.mode === 'endless') return this.endless(coins);
    const target = getLevelSpec(level).targetCoins;
    const passed = stars > 0;

    nightBg(this, 360);
    panel(this, W / 2, 372, 1040, 620);
    text(this, W / 2, 112, `ด่าน ${level}`, 34, '#c9bdf0', true);
    text(this, W / 2, 178, passed ? 'ผ่านแล้ว!' : 'ยังไม่ผ่าน', 72, passed ? '#5ee07a' : '#ff7eb6', true);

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

    this.add.image(W / 2 - 130, 412, 'coin').setDisplaySize(56, 56);
    text(this, W / 2 + 20, 412, `ได้ ${coins} เหรียญ`, 40, '#ffffff', true);
    text(this, W / 2, 470, `เป้า ${target}  ·  มีทั้งหมด ${save.coins}`, 28, '#c9bdf0');
    if (!passed) text(this, W / 2, 512, 'เหรียญที่ได้ยังเก็บไว้ใช้อัพเกรดได้นะ', 24, '#c9bdf0');

    const canNext = passed && (LEVEL_CAP === null || level < LEVEL_CAP);
    const row: [string, () => void, number][] = [];
    if (canNext) row.push(['ด่านต่อไป', () => this.scene.start('Game', { mode: 'challenge', level: level + 1 }), COLORS.lettuce]);
    row.push(['เล่นอีกครั้ง', () => this.scene.start('Game', { mode: 'challenge', level }), canNext ? 0xffffff : COLORS.tomato]);
    row.push(['อัพเกรด', () => this.scene.start('Shop', { from: 'Result', level }), COLORS.mustard]);
    row.push(['หน้าแรก', () => this.scene.start('Menu'), 0xffffff]);
    const bw = 220, gap = 20;
    const x0 = W / 2 - ((row.length - 1) * (bw + gap)) / 2;
    row.forEach(([label, fn, fill], i) => button(this, x0 + i * (bw + gap), 596, label, fn, { w: bw, h: 84, size: 32, fill }));
  }

  /** Open-shop round summary: no stars, just this round, the best round and the running total. */
  private endless(coins: number): void {
    const { endless, coins: wallet } = getSave();
    nightBg(this, 360);
    panel(this, W / 2, 372, 1040, 620);
    text(this, W / 2, 112, `เปิดร้าน · รอบ ${endless.rounds}`, 34, '#c9bdf0', true);
    text(this, W / 2, 180, 'ปิดร้าน!', 72, '#ffd23f', true);
    const best = coins > 0 && coins >= endless.bestRound;
    this.add.image(W / 2 - 150, 300, 'coin').setDisplaySize(84, 84);
    const got = text(this, W / 2 + 30, 300, `+${coins}`, 76, '#ffffff', true);
    got.setScale(0.4);
    this.tweens.add({ targets: got, scale: 1, duration: 320, ease: 'Back.Out' });
    if (best) {
      text(this, W / 2, 378, 'สถิติใหม่!', 34, '#5ee07a', true);
      this.time.delayedCall(300, () => { burst(this, W / 2, 300, 22); sfx('coin'); });
    }
    text(this, W / 2, 432, `รอบดีที่สุด ${endless.bestRound}  ·  รายได้รวม ${endless.totalEarned}`, 30, '#c9bdf0');
    text(this, W / 2, 478, `มีเหรียญ ${wallet}`, 28, '#c9bdf0');
    const row: [string, () => void, number][] = [
      ['เปิดอีกรอบ', () => this.scene.start('Game', { mode: 'endless' }), COLORS.lettuce],
      ['อัพเกรด', () => this.scene.start('Shop', { from: 'Menu' }), COLORS.mustard],
      ['หน้าแรก', () => this.scene.start('Menu'), 0xffffff],
    ];
    const bw = 260, gap = 24;
    const x0 = W / 2 - ((row.length - 1) * (bw + gap)) / 2;
    row.forEach(([label, fn, fill], i) => button(this, x0 + i * (bw + gap), 596, label, fn, { w: bw, h: 88, size: 34, fill }));
  }
}
