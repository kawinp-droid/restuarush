import Phaser from 'phaser';
import { LEVEL_CAP } from '../core/config';
import { getLevelSpec } from '../core/levels';
import type { Stars } from '../core/types';
import { sfx } from '../audio';
import { getSave } from '../saveStore';
import { W } from '../view/layout';
import { burst, button, COLORS, nightBg, panel, text } from '../view/ui';

export interface ResultData { level: number; coins: number; stars: Stars }

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  create(data: ResultData): void {
    const { level, coins, stars } = data;
    // Display only: GameScene already saved this round when time ran out.
    const save = getSave();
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
    if (canNext) row.push(['ด่านต่อไป', () => this.scene.start('Game', { level: level + 1 }), COLORS.lettuce]);
    row.push(['เล่นอีกครั้ง', () => this.scene.start('Game', { level }), canNext ? 0xffffff : COLORS.tomato]);
    row.push(['อัพเกรด', () => this.scene.start('Shop', { from: 'Result', level }), COLORS.mustard]);
    row.push(['หน้าแรก', () => this.scene.start('Menu'), 0xffffff]);
    const bw = 220, gap = 20;
    const x0 = W / 2 - ((row.length - 1) * (bw + gap)) / 2;
    row.forEach(([label, fn, fill], i) => button(this, x0 + i * (bw + gap), 596, label, fn, { w: bw, h: 84, size: 32, fill }));
  }
}
