import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { sfx } from '../audio';
import {
  energyLeft, HELPER_MAX_LEVEL, HELPER_SPOTS, HELPER_WAGE, helperUnlock, helperUpgradeCost, hireHelper, hiredToday, onLeave, staminaMax, togglePause, upgradeHelper,
  type HelperSpot,
} from '../core/helpers';
import { dayKey } from '../core/missions';
import { highestUnlockedLevel } from '../core/save';
import { getSave, updateSave } from '../saveStore';
import { fit, RASTER } from '../view/art';
import { itemIcon } from '../view/items';
import { W } from '../view/layout';
import { burst, button, COLORS, pressPop, shade, text, TXT } from '../view/ui';
import { coinBadge } from './MenuScene';
import { t, type TextKey } from '../i18n';
import type { OrderItem } from '../core/types';

const CARD_W = 360;
const CARD_H = 500;
const CARD_Y = 420;

const ICON: Record<HelperSpot, OrderItem> = { drinks: { kind: 'soda' }, fries: { kind: 'fries' }, server: { kind: 'burger', toppings: [] } };

/** Hire a helper for today at one of the small stations. */
export class HelpersScene extends Phaser.Scene {
  constructor() {
    super('Helpers');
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
    text(this, L + 180, 52, t('helpers.title'), 44, '#ffffff', true).setOrigin(0, 0.5);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Menu'), { w: 130, h: 70, size: 30, fill: 0xffffff });
    coinBadge(this, save.coins);
    text(this, W / 2, 140, t('helpers.note'), 24, TXT.soft, true);
    HELPER_SPOTS.forEach((spot, i) => this.card(spot, W / 2 + (i - 1) * (CARD_W + 30)));
  }

  private card(spot: HelperSpot, x: number): void {
    const save = getSave();
    const day = dayKey(new Date());
    const hired = hiredToday(save.helpers, day).includes(spot);
    const resting = hired && (save.helpers?.paused.includes(spot) ?? false);
    const locked = highestUnlockedLevel(save) < helperUnlock(spot);
    const wage = HELPER_WAGE[spot];
    const afford = save.coins >= wage;
    const fill = hired && !resting ? COLORS.lettuce : COLORS.panel;
    const g = this.add.graphics();
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-CARD_W / 2 - 3, -CARD_H / 2 - 3, CARD_W + 6, CARD_H + 6, 22);
    g.fillStyle(fill, 1).fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 20);
    g.lineStyle(2, shade(fill, 1.5), 1).strokeRoundedRect(-CARD_W / 2 + 4, -CARD_H / 2 + 4, CARD_W - 8, CARD_H - 8, 17);
    const top = -CARD_H / 2;
    const parts: Phaser.GameObjects.GameObject[] = [g];
    // the helper's portrait once the art is in, the station's food until then
    parts.push(RASTER[`helper_${spot}`] ? fit(this.add.image(0, top + 84, `helper_${spot}`), 140, 140) : itemIcon(this, ICON[spot], 120).setPosition(0, top + 84));
    parts.push(text(this, 0, top + 178, t(`helper.${spot}` as TextKey), 32, TXT.main, true));
    parts.push(text(this, 0, top + 232, t(`helper.${spot}.job` as TextKey), 21, hired ? TXT.main : TXT.soft, true).setWordWrapWidth(CARD_W - 40).setAlign('center'));
    const level = save.helperLevels[spot] ?? 0;
    const leave = onLeave(save.helperEnergy, spot);
    if (!locked) {
      parts.push(text(this, 0, top + 284, t('helpers.level', { n: level, max: HELPER_MAX_LEVEL }), 24, TXT.gold, true));
      parts.push(...this.staminaBar(spot, level, top + 320));
    }
    const row = top + 362;
    if (resting) parts.push(text(this, 0, row, t('helpers.paused'), 30, TXT.main, true));
    else if (hired && leave) parts.push(text(this, 0, row, t('helpers.leave'), 30, TXT.main, true));
    else if (hired) parts.push(text(this, 0, row, t('helpers.working'), 30, TXT.main, true));
    else if (locked) parts.push(text(this, 0, row, t('helpers.locked', { n: helperUnlock(spot) }), 28, TXT.soft, true));
    else {
      parts.push(this.add.image(-70, row, 'coin').setDisplaySize(40, 40));
      parts.push(text(this, -40, row, String(wage), 36, afford ? TXT.gold : TXT.bad, true).setOrigin(0, 0.5));
      parts.push(text(this, 34, row + 4, t('helpers.perDay'), 22, TXT.soft, true).setOrigin(0, 0.5));
    }
    const c = this.add.container(x, CARD_Y, parts).setSize(CARD_W, CARD_H);
    if (locked || (!hired && !afford)) c.setAlpha(0.6);
    if (!locked) this.buttons(c, spot, level, hired, resting, top + 432);
    if (hired || locked) return;
    // tapping the card hires; the upgrade button below it is its own tap
    c.setInteractive(new Phaser.Geom.Rectangle(0, 0, CARD_W, CARD_H - 110), Phaser.Geom.Rectangle.Contains);
    c.on('pointerdown', () => pressPop(this, c, 0.96));
    c.on('pointerup', () => {
      const next = hireHelper(getSave(), spot, dayKey(new Date()), highestUnlockedLevel(getSave()));
      if (!next) { sfx('reject'); return; }
      updateSave(() => next);
      sfx('coin');
      burst(this, c.x, c.y, 18);
      this.time.delayedCall(200, () => this.scene.restart());
    });
  }

  /** Stamina left: a bar going green to red, and the numbers beside it. */
  private staminaBar(spot: HelperSpot, level: number, y: number): Phaser.GameObjects.GameObject[] {
    const max = staminaMax(spot, level);
    const left = energyLeft(getSave().helperEnergy, spot, level);
    const frac = left / max;
    const bw = 170, x0 = -150;
    const g = this.add.graphics();
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(x0 - 3, y - 10, bw + 6, 20, 10);
    g.fillStyle(0x3a2f63, 1).fillRoundedRect(x0, y - 7, bw, 14, 7);
    if (left > 0) g.fillStyle(frac > 0.5 ? 0x5ee07a : frac > 0.2 ? COLORS.mustard : 0xff5f5f, 1).fillRoundedRect(x0, y - 7, Math.max(14, bw * frac), 14, 7);
    return [g, text(this, x0 + bw + 14, y, t('helpers.stamina', { n: left, max }), 21, TXT.main, true).setOrigin(0, 0.5)];
  }

  /** The upgrade button, and rest / back-to-work for a helper hired today. */
  private buttons(c: Phaser.GameObjects.Container, spot: HelperSpot, level: number, hired: boolean, resting: boolean, y: number): void {
    const cost = helperUpgradeCost(level);
    const upX = hired ? -70 : 0;
    const up = button(this, upX, y, cost === null ? t('helpers.maxLevel') : t('helpers.upgrade', { n: cost }), () => {
      const next = upgradeHelper(getSave(), spot, highestUnlockedLevel(getSave()));
      if (!next) { sfx('reject'); return; }
      updateSave(() => next);
      sfx('coin');
      burst(this, c.x + upX, c.y + y, 14);
      this.time.delayedCall(200, () => this.scene.restart());
    }, { w: 200, h: 60, size: 24, fill: COLORS.mustard, disabled: cost === null || getSave().coins < cost });
    c.add(up);
    if (cost !== null) up.add(this.add.image(-74, -2, 'coin').setDisplaySize(28, 28));
    if (!hired) return;
    c.add(button(this, 100, y, t(resting ? 'helpers.resume' : 'helpers.pause'), () => {
      updateSave((sv) => togglePause(sv, spot, dayKey(new Date())));
      this.time.delayedCall(120, () => this.scene.restart());
    }, { w: 130, h: 60, size: 26, fill: resting ? COLORS.lettuce : 0xffffff }));
  }
}
