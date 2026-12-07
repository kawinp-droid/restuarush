import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { sfx } from '../audio';
import { buyDecor, DECOR, DECOR_SPOTS, equipDecor, type DecorDef, type DecorSpot } from '../core/decor';
import { buyTheme, THEMES, useTheme, type ThemeId } from '../core/themes';
import { getSave, updateSave } from '../saveStore';
import { fit, fitWhole } from '../view/art';
import { dropThemes, queueTheme, themeArt, themeReady } from '../view/themes';
import { W } from '../view/layout';
import { burst, button, COLORS, pressPop, shade, text, TXT } from '../view/ui';
import { coinBadge } from './MenuScene';
import { t, type TextKey } from '../i18n';

const TAB_Y = 132;
/** What the open spot does, under the tabs. */
const EFFECT_Y = 190;
/** Cards, three to a row across the whole width. */
const CARD_W = 380;
const CARD_H = 150;
const CARD_GAP = 20;
const CARDS_TOP = 222;

type Tab = DecorSpot | 'theme';

/** Decor in tabs, one per spot, and the shop themes: buy a piece to put it up, tap an owned one to swap it in. */
export class DecorScene extends Phaser.Scene {
  /** The open tab; kept while the game runs so a purchase comes back to it. */
  private static tab: Tab | null = null;

  constructor() {
    super('Decor');
  }

  /** The theme cards show each theme's wall: load them for this page only. */
  preload(): void {
    for (const th of THEMES) queueTheme(this, th.id, 'wall');
    queueTheme(this, getSave().themes.current);
  }

  create(): void {
    playMusic('menu');
    centerView(this);
    const save = getSave();
    // leaving the page frees the walls of themes not in use
    this.events.once('shutdown', () => dropThemes(this, getSave().themes.current));
    const L = edges(this).left;
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x3d2c74, 0x3d2c74, COLORS.nightDeep, COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.fillStyle(COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    bg.fillStyle(COLORS.mustard, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 180, 52, t('decor.title'), 44, '#ffffff', true).setOrigin(0, 0.5);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Menu'), { w: 130, h: 70, size: 30, fill: 0xffffff });
    coinBadge(this, save.coins);

    // first visit: the first spot with something the player can afford
    // themes show once their pictures are in (docs/art-request-09); the tab only when there is one to pick
    const themes = THEMES.filter((th) => themeReady(th.id));
    const tabList: Tab[] = themes.length > 1 ? [...DECOR_SPOTS, 'theme'] : [...DECOR_SPOTS];
    const canBuy = (tb: Tab) => tb === 'theme'
      ? themes.some((th) => !save.themes.owned.includes(th.id) && th.cost <= save.coins)
      : DECOR.some((d) => d.spot === tb && !save.decor.owned.includes(d.id) && d.cost <= save.coins);
    const saved = DecorScene.tab && tabList.includes(DecorScene.tab) ? DecorScene.tab : null;
    const tab = saved ?? tabList.find(canBuy) ?? tabList[0];
    DecorScene.tab = tab;
    this.tabs(tabList, tab, canBuy);
    text(this, W / 2, EFFECT_Y, t(`decor.${tab}.effect` as TextKey), 26, TXT.soft);
    const x0 = W / 2 - CARD_W - CARD_GAP;
    const at = (i: number) => [x0 + (i % 3) * (CARD_W + CARD_GAP), CARDS_TOP + CARD_H / 2 + Math.floor(i / 3) * (CARD_H + CARD_GAP)] as const;
    if (tab === 'theme') themes.forEach((th, i) => this.themeCard(th.id, th.cost, ...at(i)));
    else DECOR.filter((d) => d.spot === tab).forEach((d, i) => this.card(d, ...at(i)));
  }

  /** The tab row; a green dot marks a tab with a piece the player can afford now. */
  private tabs(list: Tab[], current: Tab, canBuy: (s: Tab) => boolean): void {
    const tw = list.length > 5 ? 192 : 210, gap = list.length > 5 ? 10 : 14;
    const x0 = W / 2 - ((list.length - 1) * (tw + gap)) / 2;
    list.forEach((spot, i) => {
      const on = spot === current;
      const b = button(this, x0 + i * (tw + gap), TAB_Y, t(`decor.${spot}` as TextKey), () => {
        if (on) return;
        DecorScene.tab = spot;
        this.scene.restart();
      }, { w: tw, h: 46, size: list.length > 5 ? 22 : 24, fill: on ? COLORS.mustard : 0x5a4a9a });
      if (!on && canBuy(spot)) b.add(this.add.circle(tw / 2 - 12, -14, 8, 0x5ee07a).setStrokeStyle(2, COLORS.ink));
    });
  }

  private card(d: DecorDef, x: number, y: number): void {
    const save = getSave();
    const owned = save.decor.owned.includes(d.id);
    const on = save.decor.equipped[d.spot] === d.id;
    const afford = save.coins >= d.cost;
    const w = CARD_W, h = CARD_H;
    const g = this.add.graphics();
    const fill = on ? COLORS.lettuce : owned ? COLORS.indigo : COLORS.panel;
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 22);
    g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 20);
    g.lineStyle(2, shade(fill, 1.5), 1).strokeRoundedRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 16);
    const pic = fit(this.add.image(-w / 2 + 80, 0, d.id), 120, 126);
    const amount = text(this, 70, -28, effectLabel(d), 34, on ? TXT.main : TXT.gold, true);
    const parts: Phaser.GameObjects.GameObject[] = [g, pic, amount];
    if (on) parts.push(text(this, 70, 28, t('decor.on'), 32, TXT.main, true));
    else if (owned) parts.push(text(this, 70, 28, t('decor.use'), 32, TXT.main, true));
    else {
      parts.push(this.add.image(24, 28, 'coin').setDisplaySize(36, 36));
      parts.push(text(this, 84, 28, String(d.cost), 32, afford ? TXT.gold : TXT.bad, true));
    }
    const c = this.add.container(x, y, parts).setSize(w, h);
    if (!owned && !afford) c.setAlpha(0.6);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => pressPop(this, c, 0.95));
    c.on('pointerup', () => this.pick(d, c));
  }

  /** A theme: a peek at its wall, its name, and its price or whether it is up. */
  private themeCard(id: ThemeId, cost: number, x: number, y: number): void {
    const save = getSave();
    const owned = save.themes.owned.includes(id);
    const on = save.themes.current === id;
    const afford = save.coins >= cost;
    const w = CARD_W, h = CARD_H;
    const g = this.add.graphics();
    const fill = on ? COLORS.lettuce : owned ? COLORS.indigo : COLORS.panel;
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 22);
    g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 20);
    g.lineStyle(2, shade(fill, 1.5), 1).strokeRoundedRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 16);
    // a wall that did not download (offline) shows the diner's instead of a "missing" box
    const wall = this.textures.exists(themeArt(id).wall) ? themeArt(id).wall : 'bg_wall';
    const pic = fitWhole(this.add.image(-w / 2 + 108, 0, wall), 192, 120);
    const frame = this.add.graphics().lineStyle(4, COLORS.ink, 1).strokeRect(pic.x - pic.displayWidth / 2, -pic.displayHeight / 2, pic.displayWidth, pic.displayHeight);
    const parts: Phaser.GameObjects.GameObject[] = [g, pic, frame, text(this, 98, -28, t(`theme.${id}` as TextKey), 28, TXT.main, true)];
    if (on) parts.push(text(this, 98, 28, t('decor.on'), 30, TXT.main, true));
    else if (owned) parts.push(text(this, 98, 28, t('decor.use'), 30, TXT.main, true));
    else {
      parts.push(this.add.image(60, 28, 'coin').setDisplaySize(32, 32));
      parts.push(text(this, 116, 28, String(cost), 30, afford ? TXT.gold : TXT.bad, true));
    }
    const c = this.add.container(x, y, parts).setSize(w, h);
    if (!owned && !afford) c.setAlpha(0.6);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => pressPop(this, c, 0.95));
    c.on('pointerup', () => {
      const s = getSave();
      if (s.themes.current === id) return;
      const next = s.themes.owned.includes(id) ? useTheme(s, id) : buyTheme(s, id);
      if (!next) { sfx('reject'); return; }
      updateSave(() => next);
      sfx('coin');
      burst(this, c.x, c.y, 16);
      this.time.delayedCall(200, () => this.scene.restart());
    });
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
