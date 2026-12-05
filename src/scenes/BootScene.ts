import Phaser from 'phaser';
import { ASSET_KEYS } from '../assets';
import { sfx, unlockAudio } from '../audio';
import { COLORS, FONT, text } from '../view/ui';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const bar = this.add.graphics();
    this.load.on('progress', (p: number) => {
      bar.clear();
      bar.fillStyle(COLORS.ink, 1).fillRoundedRect(160, 700, 400, 32, 16);
      bar.fillStyle(COLORS.mustard, 1).fillRoundedRect(166, 706, 388 * p, 20, 10);
    });
    for (const key of ASSET_KEYS) this.load.svg(key, `assets/${key}.svg`);
  }

  async create(): Promise<void> {
    try {
      await Promise.all([document.fonts.load(`36px ${FONT}`), document.fonts.load(`bold 36px ${FONT}`)]);
    } catch {
      // fall back to system font
    }
    this.children.removeAll();
    text(this, 360, 500, 'Restuarush', 96, '#e94f37', true);
    text(this, 360, 600, 'ร้านเบอร์เกอร์แข่งกับเวลา', 40);
    const tap = text(this, 360, 900, 'แตะเพื่อเริ่ม', 48, '#3b2414', true);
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
