import Phaser from 'phaser';
import { LEVEL_CAP } from '../core/config';
import { getLevelSpec } from '../core/levels';
import type { Stars } from '../core/types';
import { sfx } from '../audio';
import { getSave } from '../saveStore';
import { H, W } from '../view/layout';
import { button, COLORS, panel, text } from '../view/ui';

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

    const g = this.add.graphics();
    g.fillStyle(0xffe2b0, 1);
    for (let x = 0; x < W; x += 80) g.fillRect(x, 0, 40, H);
    panel(this, W / 2, 650, 620, 960);
    text(this, W / 2, 260, `ด่าน ${level}`, 40, '#8a5a36', true);
    text(this, W / 2, 340, passed ? 'ผ่านแล้ว!' : 'ยังไม่ผ่าน', 80, passed ? '#2e9e44' : '#e94f37', true);

    for (let i = 0; i < 3; i++) {
      const img = this.add.image(W / 2 + (i - 1) * 150, 490, 'star_off').setDisplaySize(130, 130);
      if (i < stars) {
        this.time.delayedCall(350 + i * 300, () => {
          img.setTexture('star_on').setDisplaySize(130, 130);
          const sx = img.scaleX;
          img.setScale(0);
          this.tweens.add({ targets: img, scale: sx, duration: 300, ease: 'Back.Out' });
          sfx('coin');
        });
      }
    }

    this.add.image(W / 2 - 120, 630, 'coin').setDisplaySize(64, 64);
    text(this, W / 2 + 30, 630, `ได้ ${coins} เหรียญ`, 44, '#3b2414', true);
    text(this, W / 2, 700, `เป้า ${target}  ·  มีทั้งหมด ${save.coins}`, 30, '#8a5a36');
    if (!passed) text(this, W / 2, 750, 'เหรียญที่ได้ยังเก็บไว้ใช้อัพเกรดได้นะ', 26, '#8a5a36');

    let y = 830;
    const canNext = passed && (LEVEL_CAP === null || level < LEVEL_CAP);
    if (canNext) {
      button(this, W / 2, y, 'ด่านต่อไป', () => this.scene.start('Game', { level: level + 1 }), { w: 420, fill: COLORS.lettuce });
      y += 120;
    }
    button(this, W / 2, y, 'เล่นอีกครั้ง', () => this.scene.start('Game', { level }), { w: 420, fill: canNext ? 0xffffff : COLORS.tomato, color: canNext ? '#3b2414' : '#ffffff' });
    y += 120;
    button(this, W / 2 - 110, y, 'อัพเกรด', () => this.scene.start('Shop', { from: 'Result', level }), { w: 200, h: 84, size: 32, fill: COLORS.mustard, color: '#3b2414' });
    button(this, W / 2 + 110, y, 'หน้าแรก', () => this.scene.start('Menu'), { w: 200, h: 84, size: 32, fill: 0xffffff, color: '#3b2414' });
  }
}
