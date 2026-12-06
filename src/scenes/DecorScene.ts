import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { sfx } from '../audio';
import { buyDecor, DECOR, DECOR_SPOTS, equipDecor, type DecorDef, type DecorSpot } from '../core/decor';
import { getSave, updateSave } from '../saveStore';
import { fit } from '../view/art';
import { W } from '../view/layout';
import { burst, button, COLORS, pressPop, shade, text, TXT } from '../view/ui';
import { coinBadge } from './MenuScene';
import { t, type TextKey } from '../i18n';

const ROW_TOP = 168;
const ROW_H = 108;

/** Five decor spots, three pieces each (six pictures): buy a piece to put it up, tap an owned one to swap it in. */
export class DecorScene extends Phaser.Scene {
  constructor() {
    super('Decor');
  }

  create(): void {
    playMusic('menu');
    centerView(this);
    const save = getSave();
    const L = edges(this).left;
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x3d2c74, 0x3d2c74, COLORS.nightDeep, COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.fillStyle(COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    bg.fillStyle(COLORS.mustard, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 180, 52, t('decor.title'), 44, '#ffffff', true).setOrigin(0, 0.5);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Menu'), { w: 130, h: 70, size: 30, fill: 0xffffff });
    coinBadge(this, save.coins);

    DECOR_SPOTS.forEach((spot, i) => this.row(spot, ROW_TOP + i * ROW_H));
  }

  private row(spot: DecorSpot, y: number): void {
    const x0 = W / 2 - 600;
    text(this, x0, y - 18, t(`decor.${spot}` as TextKey), 30, TXT.main, true).setOrigin(0, 0.5);
    text(this, x0, y + 22, t(`decor.${spot}.effect` as TextKey), 22, TXT.soft).setOrigin(0, 0.5);
    const pieces = DECOR.filter((d) => d.spot === spot);
    // a row of six (the pictures) uses half-width cards in the same space as three
    if (pieces.length > 3) pieces.forEach((d, i) => this.card(d, W / 2 - 195 + i * 150, y, true));
    else pieces.forEach((d, i) => this.card(d, W / 2 - 120 + i * 300, y));
  }

  private card(d: DecorDef, x: number, y: number, small = false): void {
    const save = getSave();
    const owned = save.decor.owned.includes(d.id);
    const on = save.decor.equipped[d.spot] === d.id;
    const afford = save.coins >= d.cost;
    const w = small ? 138 : 280, h = 96;
    const g = this.add.graphics();
    const fill = on ? COLORS.lettuce : owned ? COLORS.indigo : COLORS.panel;
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 20);
    g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 18);
    g.lineStyle(2, shade(fill, 1.5), 1).strokeRoundedRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 15);
    // a half-width card: picture on the left, effect and price stacked on the right, a little smaller
    const tx = small ? 30 : 34, picX = small ? -w / 2 + 34 : -w / 2 + 50, picS = small ? 64 : 80, fs = small ? 21 : 26;
    const pic = fit(this.add.image(picX, 0, d.id), picS, small ? 84 : 80);
    const amount = text(this, tx, -20, effectLabel(d), small ? 21 : 24, on ? TXT.main : TXT.gold, true);
    const parts: Phaser.GameObjects.GameObject[] = [g, pic, amount];
    if (on) parts.push(text(this, tx, 20, t('decor.on'), fs, TXT.main, true));
    else if (owned) parts.push(text(this, tx, 20, t('decor.use'), fs, TXT.main, true));
    else if (small) {
      parts.push(this.add.image(tx - 31, 20, 'coin').setDisplaySize(20, 20));
      parts.push(text(this, tx + 5, 20, String(d.cost), 19, afford ? TXT.gold : TXT.bad, true));
    } else {
      parts.push(this.add.image(4, 20, 'coin').setDisplaySize(30, 30));
      parts.push(text(this, 50, 20, String(d.cost), 26, afford ? TXT.gold : TXT.bad, true));
    }
    const c = this.add.container(x, y, parts).setSize(w, h);
    if (!owned && !afford) c.setAlpha(0.6);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => pressPop(this, c, 0.95));
    c.on('pointerup', () => this.pick(d, c));
  }

  private pick(d: DecorDef, c: Phaser.GameObjects.Container): void {
    const save = getSave();
    if (save.decor.equipped[d.spot] === d.id) return;
    const next = save.decor.owned.includes(d.id) ? equipDecor(save, d.id) : buyDecor(save, d.id);
    if (!next) { sfx('reject'); return; }
    updateSave(() => next);
    sfx('coin');
    burst(this, c.x, c.y, 16);
    this.time.delayedCall(200, () => this.scene.restart());
  }
}

/** "+12%" style label for a piece's effect. */
function effectLabel(d: DecorDef): string {
  return `+${Math.round(d.power * 100)}%`;
}

