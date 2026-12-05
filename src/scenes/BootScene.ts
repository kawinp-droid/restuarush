import Phaser from 'phaser';
import { ASSET_KEYS } from '../assets';
import { sfx, unlockAudio } from '../audio';
import { COLORS, FONT, INK, nightBg, text, TXT } from '../view/ui';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const bar = this.add.graphics();
    this.load.on('progress', (p: number) => {
      bar.clear();
      bar.fillStyle(COLORS.ink, 1).fillRoundedRect(440, 400, 400, 32, 16);
      bar.fillStyle(COLORS.tomato, 1).fillRoundedRect(446, 406, 388 * p, 20, 10);
    });
    for (const key of ASSET_KEYS) this.load.svg(key, `assets/${key}.svg`);
  }

  async create(): Promise<void> {
    try {
      await Promise.all([document.fonts.load(`36px ${FONT}`), document.fonts.load(`bold 36px ${FONT}`)]);
    } catch {
      // fall back to system font
    }
    this.children.removeAll(true);
    nightBg(this, 360);
    text(this, 640, 250, 'Restuarush', 96, TXT.pink, true).setStroke(INK, 14);
    text(this, 640, 345, 'ร้านเบอร์เกอร์แข่งกับเวลา', 40, TXT.soft);
    const tap = text(this, 640, 520, 'แตะเพื่อเริ่ม', 48, '#ffffff', true);
    this.tweens.add({ targets: tap, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });
    this.input.once('pointerup', () => {
      unlockAudio();
      sfx('tap');
      const dev = import.meta.env.DEV ? new URLSearchParams(location.search).get('level') : null;
      if (dev) this.scene.start('Game', { level: Number(dev) });
      else this.scene.start('Menu');
    });
  }
}
