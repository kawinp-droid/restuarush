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

    nightBg(this, 490);
    panel(this, W / 2, 650, 620, 960);
    text(this, W / 2, 260, `ด่าน ${level}`, 40, '#c9bdf0', true);
    text(this, W / 2, 340, passed ? 'ผ่านแล้ว!' : 'ยังไม่ผ่าน', 80, passed ? '#5ee07a' : '#ff7eb6', true);

    for (let i = 0; i < 3; i++) {
      const img = this.add.image(W / 2 + (i - 1) * 150, 490, 'star_off').setDisplaySize(130, 130);
      if (i < stars) {
        this.time.delayedCall(350 + i * 300, () => {
          img.setTexture('star_on').setDisplaySize(130, 130);
          const sx = img.scaleX;
          img.setScale(0);
          this.tweens.add({ targets: img, scale: sx, duration: 300, ease: 'Back.Out' });
          burst(this, img.x, img.y, 14);
          sfx('coin');
        });
      }
    }

    this.add.image(W / 2 - 120, 630, 'coin').setDisplaySize(64, 64);
    text(this, W / 2 + 30, 630, `ได้ ${coins} เหรียญ`, 44, '#ffffff', true);
    text(this, W / 2, 700, `เป้า ${target}  ·  มีทั้งหมด ${save.coins}`, 30, '#c9bdf0');
    if (!passed) text(this, W / 2, 750, 'เหรียญที่ได้ยังเก็บไว้ใช้อัพเกรดได้นะ', 26, '#c9bdf0');

    let y = 830;
    const canNext = passed && (LEVEL_CAP === null || level < LEVEL_CAP);
    if (canNext) {
      button(this, W / 2, y, 'ด่านต่อไป', () => this.scene.start('Game', { level: level + 1 }), { w: 420, fill: COLORS.lettuce });
      y += 120;
    }
    button(this, W / 2, y, 'เล่นอีกครั้ง', () => this.scene.start('Game', { level }), { w: 420, fill: canNext ? 0xffffff : COLORS.tomato });
    y += 120;
    button(this, W / 2 - 110, y, 'อัพเกรด', () => this.scene.start('Shop', { from: 'Result', level }), { w: 200, h: 84, size: 32, fill: COLORS.mustard });
    button(this, W / 2 + 110, y, 'หน้าแรก', () => this.scene.start('Menu'), { w: 200, h: 84, size: 32, fill: 0xffffff });
  }
}
