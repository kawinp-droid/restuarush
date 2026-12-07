import Phaser from 'phaser';
import { centerView } from '../view/screen';
import { setMusicMuted } from '../music';
import { getSave } from '../saveStore';
import { ASSET_KEYS } from '../assets';
import { RASTER, rasterKeys } from '../view/art';
import { isThemeKey, queueTheme } from '../view/themes';
import { sfx, unlockAudio } from '../audio';
import { syncShop } from '../net/ranking';
import { COLORS, FONT, INK, nightBg, text, TXT } from '../view/ui';
import { t } from '../i18n';

/** Startup progress for the self-diagnosis box in index.html. */
function stage(name: string): void {
  const w = window as unknown as { __restuarushStage?: string; __restuarushReady?: boolean };
  w.__restuarushStage = name;
  if (name === 'ready') w.__restuarushReady = true;
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    stage('loading');
    centerView(this);
    const bar = this.add.graphics();
    this.load.on('progress', (p: number) => {
      bar.clear();
      bar.fillStyle(COLORS.ink, 1).fillRoundedRect(440, 400, 400, 32, 16);
      bar.fillStyle(COLORS.tomato, 1).fillRoundedRect(446, 406, 388 * p, 20, 10);
    });
    // AI raster art where it exists, the original SVG otherwise
    for (const key of ASSET_KEYS) {
      if (RASTER[key]) this.load.image(key, `assets/${key}.webp`);
      else this.load.svg(key, `assets/${key}.svg`);
    }
    // theme pictures: only the one in use (the others load in the Decor page)
    for (const key of rasterKeys(ASSET_KEYS)) if (!isThemeKey(key)) this.load.image(key, `assets/${key}.webp`);
    queueTheme(this, getSave().themes.current);
  }

  async create(): Promise<void> {
    setMusicMuted(getSave().musicMuted);
    try {
      await Promise.all([document.fonts.load(`36px ${FONT}`), document.fonts.load(`bold 36px ${FONT}`)]);
    } catch {
      // fall back to system font
    }
    stage('ready');
    this.children.removeAll(true);
    nightBg(this, 360);
    text(this, 640, 290, 'Restuarush', 96, TXT.pink, true).setStroke(INK, 14);
    const tap = text(this, 640, 520, t('boot.tap'), 48, '#ffffff', true);
    text(this, 640, 690, `v${__VERSION__}`, 20, TXT.soft).setAlpha(0.6);
    this.tweens.add({ targets: tap, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });
    this.input.once('pointerup', () => {
      unlockAudio();
      sfx('tap');
      void syncShop(); // anything that failed to upload last time
      const dev = import.meta.env.DEV ? new URLSearchParams(location.search).get('level') : null;
      if (dev) this.scene.start('Game', dev === 'endless' ? { mode: 'endless' } : { mode: 'challenge', level: Number(dev) });
      else this.scene.start('Menu');
    });
  }
}
