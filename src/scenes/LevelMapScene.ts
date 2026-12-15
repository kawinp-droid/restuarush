import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { LEVEL_CAP } from '../core/config';
import { highestUnlockedLevel } from '../core/save';
import { getSave } from '../saveStore';
import { button, COLORS, nightBg, text } from '../view/ui';
import { LevelTiles } from '../view/levelTiles';
import { coinBadge } from './MenuScene';
import { RULES_NAME, showLevelRules } from '../view/levelRules';
import { t } from '../i18n';

export class LevelMapScene extends Phaser.Scene {
  private dragDist = 0;

  constructor() {
    super('LevelMap');
  }

  create(): void {
    centerView(this);
    const L = edges(this).left;
    playMusic('menu');
    const save = getSave();
    const unlocked = highestUnlockedLevel(save);
    const shown = LEVEL_CAP !== null && unlocked >= LEVEL_CAP ? unlocked : unlocked + 1;
    nightBg(this, 400);
    // Only the tiles near the viewport exist (see view/levelTiles): with hundreds of levels
    // unlocked, drawing every one is what made this map stutter on a phone.
    const tiles = new LevelTiles(this, {
      shown,
      unlocked,
      stars: (l) => save.stars[l] ?? 0,
      color: (_l, open, stars) => (open ? (stars > 0 ? 0x6a4fd0 : COLORS.tomato) : 0x2e2850),
      highlight: true,
      onOpen: (level) => {
        if (this.dragDist > 12) return;
        showLevelRules(this, level, () => this.scene.start('Game', { mode: 'challenge', level }));
      },
    });

    // Header drawn on top of the scrolling list.
    const head = this.add.graphics().setDepth(50);
    head.fillStyle(COLORS.nightDeep, 0.95).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    head.fillStyle(COLORS.ink, 1).fillRect(FULL.x, 98, FULL.w, 6);
    head.fillStyle(COLORS.tomato, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 180, 52, t('map.title'), 44, '#ffffff', true).setOrigin(0, 0.5).setDepth(51);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Menu'), { w: 130, h: 70, size: 30, fill: 0xffffff }).setDepth(51);
    coinBadge(this, save.coins).setDepth(101);

    // Vertical drag-to-scroll when the list is taller than the screen.
    this.input.on('pointerdown', () => { this.dragDist = 0; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || this.children.getByName(RULES_NAME)) return;
      const dy = p.y - p.prevPosition.y;
      this.dragDist += Math.abs(dy);
      tiles.dragBy(dy);
    });
  }
}
