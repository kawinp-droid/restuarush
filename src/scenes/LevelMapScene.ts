import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { fit } from '../view/art';
import { LEVEL_CAP } from '../core/config';
import { highestUnlockedLevel } from '../core/save';
import { getSave } from '../saveStore';
import { H, W } from '../view/layout';
import { button, COLORS, nightBg, shade, text } from '../view/ui';
import { coinBadge } from './MenuScene';
import { RULES_NAME, showLevelRules } from '../view/levelRules';
import { t } from '../i18n';

const COLS = 7;
const CELL = 160;
const TOP = 80;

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
    const list = this.add.container(0, 0);
    for (let l = 1; l <= shown; l++) {
      const x = W / 2 + ((l - 1) % COLS - (COLS - 1) / 2) * CELL;
      const y = TOP + 90 + Math.floor((l - 1) / COLS) * (CELL + 20);
      list.add(this.levelTile(x, y, l, l <= unlocked, save.stars[l] ?? 0));
    }

    // Header drawn on top of the scrolling list.
    const head = this.add.graphics().setDepth(50);
    head.fillStyle(COLORS.nightDeep, 0.95).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    head.fillStyle(COLORS.ink, 1).fillRect(FULL.x, 98, FULL.w, 6);
    head.fillStyle(COLORS.tomato, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 180, 52, t('map.title'), 44, '#ffffff', true).setOrigin(0, 0.5).setDepth(51);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Menu'), { w: 130, h: 70, size: 30, fill: 0xffffff }).setDepth(51);
    coinBadge(this, save.coins).setDepth(101);

    // Vertical drag-to-scroll when the list is taller than the screen.
    const rows = Math.ceil(shown / COLS);
    const contentBottom = TOP + 90 + rows * (CELL + 20);
    const minY = Math.min(0, H - 60 - contentBottom);
    list.y = Math.max(minY, Math.min(0, H / 2 - (TOP + 90 + Math.floor((unlocked - 1) / COLS) * (CELL + 20))));
    this.input.on('pointerdown', () => { this.dragDist = 0; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || this.children.getByName(RULES_NAME)) return;
      const dy = p.y - p.prevPosition.y;
      this.dragDist += Math.abs(dy);
      list.y = Phaser.Math.Clamp(list.y + dy, minY, 0);
    });
  }

  private levelTile(x: number, y: number, level: number, open: boolean, stars: number): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    const s = 128;
    const f = open ? (stars > 0 ? 0x6a4fd0 : COLORS.tomato) : 0x2e2850;
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-s / 2 - 3, -s / 2 - 3, s + 6, s + 14, 28);
    g.fillStyle(shade(f, 0.6), 1).fillRoundedRect(-s / 2, -s / 2 + 8, s, s, 26);
    g.fillStyle(f, 1).fillRoundedRect(-s / 2, -s / 2, s, s, 26);
    if (open) g.fillStyle(0xffffff, 0.3).fillRoundedRect(-s / 2 + 14, -s / 2 + 8, s - 28, 12, 6);
    g.lineStyle(3, shade(f, 1.5), open ? 1 : 0.4).strokeRoundedRect(-s / 2 + 3, -s / 2 + 3, s - 6, s - 6, 23);
    const parts: Phaser.GameObjects.GameObject[] = [g];
    if (open) {
      parts.push(text(this, 0, -12, String(level), 52, '#ffffff', true));
      for (let i = 0; i < 3; i++) {
        parts.push(this.add.image((i - 1) * 34, 36, i < stars ? 'star_on' : 'star_off').setDisplaySize(32, 32));
      }
    } else {
      parts.push(fit(this.add.image(0, -4, 'lock'), 56, 56));
    }
    const c = this.add.container(x, y, parts).setSize(s, s + 6);
    if (open) {
      c.setInteractive({ useHandCursor: true });
      c.on('pointerup', () => {
        if (this.dragDist > 12) return;
        showLevelRules(this, level, () => this.scene.start('Game', { mode: 'challenge', level }));
      });
    }
    return c;
  }
}
