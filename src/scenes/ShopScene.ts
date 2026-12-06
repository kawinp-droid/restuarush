import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { buyUpgrade, highestUnlockedLevel } from '../core/save';
import { isUpgradeVisible, UPGRADES, upgradeCost, type UpgradeId } from '../core/upgrades';
import { sfx } from '../audio';
import { getSave, updateSave } from '../saveStore';
import { H, W } from '../view/layout';
import { button, COLORS, setButtonEnabled, text } from '../view/ui';
import { coinBadge } from './MenuScene';
import { t } from '../i18n';

const ICON: Record<UpgradeId, string> = {
  grillSpeed: 'grill_slot', grillSlots: 'grill_slot', grillBurn: 'patty_cooked', fryerSpeed: 'fryer', fryerPortions: 'fries',
  decor: 'customer_3_happy', sign: 'star_on', sodaSpeed: 'soda_machine', ovenSpeed: 'oven', counter: 'customer_1_happy',
  plate2: 'plate', soda2: 'soda_cup', oven2: 'oven', pizza2: 'pizza_base', ice2: 'cone_2', fryer2: 'fryer', openHours: 'coin',
  recipeBurger: 'bun_top', recipeFries: 'fries', recipeSoda: 'soda_cup', recipePizza: 'pizza_base', recipeIcecream: 'cone_2',
  recipeChicken: 'chicken_fried', tipJar: 'shop_tipjar', sofa: 'shop_sofa',
};

/** The shop's tabs, left to right; every upgrade sits in one. */
const TABS = ['kitchen', 'equip', 'shop', 'recipe'] as const;
type Tab = (typeof TABS)[number];
const TAB_OF: Record<UpgradeId, Tab> = {
  grillSpeed: 'kitchen', grillSlots: 'kitchen', grillBurn: 'kitchen', fryerSpeed: 'kitchen', fryerPortions: 'kitchen',
  sodaSpeed: 'kitchen', ovenSpeed: 'kitchen',
  plate2: 'equip', soda2: 'equip', oven2: 'equip', pizza2: 'equip', ice2: 'equip', fryer2: 'equip', counter: 'equip',
  decor: 'shop', sign: 'shop', tipJar: 'shop', sofa: 'shop', openHours: 'shop',
  recipeBurger: 'recipe', recipeFries: 'recipe', recipeSoda: 'recipe', recipePizza: 'recipe', recipeIcecream: 'recipe',
  recipeChicken: 'recipe',
};
const TAB_Y = 132;
const LIST_TOP = 160;
const ROW_H = 112;

export interface ShopData { from: 'Menu' | 'Result'; level?: number }

export class ShopScene extends Phaser.Scene {
  private from: ShopData = { from: 'Menu' };
  private scrollY = 0;
  /** True while a finger is scrolling the list, so its release does not buy anything. */
  private dragging = false;
  private maxScroll = 0;
  private list: Phaser.GameObjects.Container | null = null;
  private listening = false;
  /** The open tab; kept while the game runs so a purchase or a trip away comes back to it. */
  private static tab: Tab | null = null;

  constructor() {
    super('Shop');
  }

  init(data: ShopData): void {
    this.from = data?.from ? data : { from: 'Menu' };
    this.scrollY = 0;
    this.listening = false;
  }

  create(): void {
    playMusic('menu');
    centerView(this);
    const L = edges(this).left;
    this.children.removeAll(true);
    const save = getSave();
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x3d2c74, 0x3d2c74, COLORS.nightDeep, COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    const list = this.add.container(0, 0);
    const g = this.add.graphics().setDepth(10);
    g.fillStyle(COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    g.fillStyle(0x3d2c74, 1).fillRect(FULL.x, 100, FULL.w, LIST_TOP - 100);
    g.fillStyle(COLORS.ink, 1).fillRect(FULL.x, 98, FULL.w, 6);
    g.fillStyle(COLORS.mustard, 1).fillRect(FULL.x, 98, FULL.w, 3);
    // header and tabs swallow taps so rows scrolled underneath them cannot be pressed
    this.add.zone(W / 2, (LIST_TOP + FULL.y) / 2, FULL.w, LIST_TOP - FULL.y).setInteractive().setDepth(10);
    text(this, L + 180, 52, t('shop.title'), 44, '#ffffff', true).setOrigin(0, 0.5).setDepth(11);
    button(this, L + 90, 50, t('common.back'), () => this.back(), { w: 130, h: 70, size: 30, fill: 0xffffff }).setDepth(11);
    coinBadge(this, save.coins);

    const top = highestUnlockedLevel(save);
    const shown = UPGRADES.filter((u) => isUpgradeVisible(u, top));
    const open = (u: (typeof UPGRADES)[number]) => upgradeCost(u, save.upgrades[u.id] ?? 0) !== null;
    // first visit: the first tab with something left to buy
    const tab = ShopScene.tab ?? TABS.find((tb) => shown.some((u) => TAB_OF[u.id] === tb && open(u))) ?? 'kitchen';
    ShopScene.tab = tab;
    this.tabs(tab, shown, save.coins);
    // what can still be bought first, maxed ones after, each group in the usual order
    const visible = shown.filter((u) => TAB_OF[u.id] === tab)
      .sort((a, b) => Number(upgradeCost(a, save.upgrades[a.id] ?? 0) === null) - Number(upgradeCost(b, save.upgrades[b.id] ?? 0) === null));
    // Two columns of rows; the list scrolls when it is taller than the screen.
    const perCol = Math.ceil(visible.length / 2);
    const rowH = ROW_H;
    const colW = (W - 60) / 2;
    this.maxScroll = Math.max(0, LIST_TOP + 12 + perCol * rowH + 16 - H);
    this.scrollY = Math.min(this.scrollY, this.maxScroll);
    this.list = list;
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { list.add(o); return o; };
    visible.forEach((u, i) => {
      const cx = 20 + (i >= perCol ? colW + 20 : 0);
      const y = LIST_TOP + 12 + rowH * (i % perCol) + rowH / 2;
      const lvl = save.upgrades[u.id] ?? 0;
      const cost = upgradeCost(u, lvl);
      const rg = add(this.add.graphics());
      rg.fillStyle(COLORS.ink, 1).fillRoundedRect(cx - 3, y - rowH / 2 + 3, colW + 6, rowH - 6, 22);
      rg.fillStyle(COLORS.panel, 1).fillRoundedRect(cx, y - rowH / 2 + 6, colW, rowH - 12, 20);
      rg.fillStyle(0x4a3d88, 1).fillRoundedRect(cx + 10, y - rowH / 2 + 14, 92, rowH - 28, 16);
      const icon = add(this.add.image(cx + 56, y, ICON[u.id]));
      icon.setScale(64 / Math.max(icon.width, icon.height));
      // a secret recipe: the dish with a little gold star
      if (u.id.startsWith('recipe')) add(this.add.image(cx + 84, y - 26, 'star_on').setDisplaySize(30, 30));
      add(text(this, cx + 116, y - 16, t(`upg.${u.id}.name`), 30, '#ffffff', true).setOrigin(0, 0.5));
      add(text(this, cx + 116, y + 20, `${t(`upg.${u.id}.desc`)} · ${t('shop.level', { n: lvl, max: u.maxLevel })}`, 22, '#c9bdf0').setOrigin(0, 0.5));
      if (cost === null) {
        add(text(this, cx + colW - 100, y, t('shop.maxed'), 28, '#5ee07a', true));
        return;
      }
      const b = add(button(this, cx + colW - 100, y, `${cost}`, () => {
        if (this.dragging) return;
        const next = buyUpgrade(getSave(), u.id);
        if (!next) { sfx('reject'); return; }
        updateSave(() => next);
        sfx('coin');
        this.create();
      }, { w: 160, h: Math.min(76, rowH - 26), size: 30, fill: COLORS.lettuce }));
      const label = b.getData('label') as Phaser.GameObjects.Text;
      label.setX(14);
      b.add(this.add.image(-44, 0, 'coin').setDisplaySize(36, 36));
      setButtonEnabled(b, save.coins >= cost, COLORS.lettuce);
    });

    list.y = -this.scrollY;
    this.listenScroll();
  }

  /** The tab row; a green dot marks a tab with something the player can afford now. */
  private tabs(current: Tab, shown: typeof UPGRADES, coins: number): void {
    const tw = 230, gap = 14;
    const x0 = W / 2 - ((TABS.length - 1) * (tw + gap)) / 2;
    TABS.forEach((tb, i) => {
      const items = shown.filter((u) => TAB_OF[u.id] === tb);
      if (!items.length) return;
      const on = tb === current;
      const b = button(this, x0 + i * (tw + gap), TAB_Y, t(`shop.tab.${tb}`), () => {
        if (tb === current) return;
        ShopScene.tab = tb;
        this.scrollY = 0;
        this.create();
      }, { w: tw, h: 46, size: 24, fill: on ? COLORS.mustard : 0x5a4a9a }).setDepth(12);
      const buyable = items.some((u) => { const c = upgradeCost(u, getSave().upgrades[u.id] ?? 0); return c !== null && c <= coins; });
      if (buyable && !on) b.add(this.add.circle(tw / 2 - 12, -14, 8, 0x5ee07a).setStrokeStyle(2, COLORS.ink));
    });
  }

  /** Drag (or mouse wheel) scrolls the list; registered once per scene start. */
  private listenScroll(): void {
    if (this.listening) return;
    this.listening = true;
    const apply = (): void => { if (this.list) this.list.y = -this.scrollY; };
    let startY = 0;
    let startScroll = 0;
    let down = false;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      down = true;
      this.dragging = false;
      startY = p.y;
      startScroll = this.scrollY;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!down || this.maxScroll === 0) return;
      if (Math.abs(p.y - startY) > 12) this.dragging = true;
      if (!this.dragging) return;
      this.scrollY = Phaser.Math.Clamp(startScroll - (p.y - startY), 0, this.maxScroll);
      apply();
    });
    this.input.on('pointerup', () => {
      down = false;
      // let the button's own pointerup see the flag first
      this.time.delayedCall(0, () => { this.dragging = false; });
    });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      this.scrollY = Phaser.Math.Clamp(this.scrollY + dy, 0, this.maxScroll);
      apply();
    });
  }

  private back(): void {
    if (this.from.from === 'Result' && this.from.level) this.scene.start('LevelMap');
    else this.scene.start('Menu');
  }
}
