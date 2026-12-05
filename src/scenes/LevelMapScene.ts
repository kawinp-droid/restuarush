import Phaser from 'phaser';
import { LEVEL_CAP } from '../core/config';
import { highestUnlockedLevel } from '../core/save';
import { getSave } from '../saveStore';
import { H, W } from '../view/layout';
import { button, COLORS, text } from '../view/ui';
import { coinBadge } from './MenuScene';

const COLS = 4;
const CELL = 150;
const TOP = 180;

export class LevelMapScene extends Phaser.Scene {
  private dragDist = 0;

  constructor() {
    super('LevelMap');
  }

  create(): void {
    const save = getSave();
    const unlocked = highestUnlockedLevel(save);
    const shown = LEVEL_CAP !== null && unlocked >= LEVEL_CAP ? unlocked : unlocked + 1;
    const list = this.add.container(0, 0);
    for (let l = 1; l <= shown; l++) {
      const x = W / 2 + ((l - 1) % COLS - (COLS - 1) / 2) * CELL;
      const y = TOP + 90 + Math.floor((l - 1) / COLS) * (CELL + 20);
      list.add(this.levelTile(x, y, l, l <= unlocked, save.stars[l] ?? 0));
    }

    // Header drawn on top of the scrolling list.
    const head = this.add.graphics().setDepth(50);
    head.fillStyle(COLORS.tomato, 1).fillRect(0, 0, W, 120);
    head.lineStyle(4, COLORS.ink, 1).lineBetween(0, 120, W, 120);
    text(this, 180, 60, 'เลือกด่าน', 44, '#ffffff', true).setOrigin(0, 0.5).setDepth(51);
    button(this, 90, 60, 'กลับ', () => this.scene.start('Menu'), { w: 130, h: 70, size: 30, fill: 0xffffff, color: '#3b2414' }).setDepth(51);
    coinBadge(this, save.coins).setDepth(101);

    // Vertical drag-to-scroll when the list is taller than the screen.
    const rows = Math.ceil(shown / COLS);
    const contentBottom = TOP + 90 + rows * (CELL + 20);
    const minY = Math.min(0, H - 60 - contentBottom);
    list.y = Math.max(minY, Math.min(0, H / 2 - (TOP + 90 + Math.floor((unlocked - 1) / COLS) * (CELL + 20))));
    this.input.on('pointerdown', () => { this.dragDist = 0; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown) return;
      const dy = p.y - p.prevPosition.y;
      this.dragDist += Math.abs(dy);
      list.y = Phaser.Math.Clamp(list.y + dy, minY, 0);
    });
  }

  private levelTile(x: number, y: number, level: number, open: boolean, stars: number): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    const s = 128;
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-s / 2, -s / 2 + 6, s, s, 26);
    g.fillStyle(open ? 0xffffff : COLORS.grey, 1).fillRoundedRect(-s / 2, -s / 2, s, s, 26);
    g.lineStyle(5, COLORS.ink, 1).strokeRoundedRect(-s / 2, -s / 2, s, s, 26);
    const parts: Phaser.GameObjects.GameObject[] = [g];
    if (open) {
      parts.push(text(this, 0, -12, String(level), 52, '#3b2414', true));
      for (let i = 0; i < 3; i++) {
        parts.push(this.add.image((i - 1) * 34, 36, i < stars ? 'star_on' : 'star_off').setDisplaySize(32, 32));
      }
    } else {
      parts.push(this.add.image(0, -4, 'lock').setDisplaySize(56, 56));
    }
    const c = this.add.container(x, y, parts).setSize(s, s + 6);
    if (open) {
      c.setInteractive({ useHandCursor: true });
      c.on('pointerup', () => {
        if (this.dragDist > 12) return;
        this.scene.start('Game', { level });
      });
    }
    return c;
  }
}
