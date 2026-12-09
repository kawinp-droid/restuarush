import Phaser from 'phaser';
import { sfx } from '../audio';
import { branchStation, type BranchId } from '../core/branch/data';
import { branchLevelSpec } from '../core/branch/levels';
import { branchOpenLevel } from '../core/branch/progress';
import { branchDecorCost, branchUpgradeCost, shownBranchUpgrades, buyBranchDecor, buyBranchUpgrade, equipBranchDecor } from '../core/branch/upgrades';
import { DECOR, DECOR_SPOTS, type DecorDef } from '../core/decor';
import { t, type TextKey } from '../i18n';
import { getSave, updateSave } from '../saveStore';
import { fit } from '../view/art';
import { branchImage, dropBranchArtWhenLeaving } from '../view/branchArt';
import { H, W } from '../view/layout';
import { centerView, edges, FULL } from '../view/screen';
import { burst, button, COLORS, pressPop, shade, text, TXT } from '../view/ui';
import { coinBadge } from './MenuScene';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

export interface BranchShopData { branch: BranchId; tab: 'upgrades' | 'decor' }

const CARD_W = 380;
const CARD_H = 120;
const GAP = 14;
const TOP = 200;

/** One branch's upgrades, or its decor (the main shop's pieces, at the branch's prices). */
export class BranchShopScene extends Phaser.Scene {
  private b: BranchId = 'beach';
  private tab: BranchShopData['tab'] = 'upgrades';

  constructor() {
    super('BranchShop');
  }

  init(data: BranchShopData): void {
    this.b = data.branch;
    this.tab = data.tab ?? 'upgrades';
  }

  private go(scene: string, data: object): void {
    dropBranchArtWhenLeaving(this, scene);
    this.scene.start(scene, data);
  }

  create(): void {
    centerView(this);
    const L = edges(this).left;
    const save = getSave();
    branchImage(this, W / 2, H / 2, `br_${this.b}_bg`, FULL.w, FULL.h);
    this.add.graphics().fillStyle(0x1a1430, 0.7).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    const head = this.add.graphics();
    head.fillStyle(COLORS.nightDeep, 0.95).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    head.fillStyle(COLORS.mustard, 1).fillRect(FULL.x, 98, FULL.w, 3);
    const name = tx(`branch.name.${this.b}`);
    text(this, L + 180, 52, tx(this.tab === 'upgrades' ? 'branch.shop.title' : 'branch.decor.title', { name }), 38, '#ffffff', true).setOrigin(0, 0.5);
    button(this, L + 90, 50, t('common.back'), () => this.go('BranchHub', { branch: this.b }), { w: 130, h: 70, size: 30, fill: 0xffffff });
    coinBadge(this, save.coins);
    (['upgrades', 'decor'] as const).forEach((tb, i) => {
      const on = tb === this.tab;
      button(this, W / 2 + (i - 0.5) * 230, 140, tx(tb === 'upgrades' ? 'branch.shop' : 'branch.decor'), () => {
        if (!on) this.scene.restart({ branch: this.b, tab: tb });
      }, { w: 210, h: 54, size: 26, fill: on ? COLORS.mustard : 0x5a4a9a });
    });
    const at = (i: number) => [W / 2 + ((i % 3) - 1) * (CARD_W + GAP), TOP + CARD_H / 2 + Math.floor(i / 3) * (CARD_H + GAP)] as const;
    if (this.tab === 'upgrades') shownBranchUpgrades(this.b, branchLevelSpec(this.b, branchOpenLevel(save.branches[this.b])).menu).forEach((u, i) => this.upgradeCard(u.id, u.maxLevel, ...at(i)));
    else {
      // the first piece of each spot, then the next ones once the one before is owned
      const br = save.branches[this.b];
      const list = DECOR_SPOTS.flatMap((spot) => DECOR.filter((d) => d.spot === spot && Number(d.id.split('_')[1]) <= 3))
        .filter((d) => {
          const n = Number(d.id.split('_')[1]);
          return n === 1 || br.decor.owned.includes(`${d.spot}_${n - 1}` as DecorDef['id']);
        });
      list.slice(0, 12).forEach((d, i) => this.decorCard(d, ...at(i)));
    }
  }

  private upgradeName(id: string): string {
    if (id.startsWith('speed_')) return tx('branch.upg.speed', { station: tx(`branch.station.${branchStation(this.b, id.slice(6)).id}`) });
    if (id.startsWith('more_')) return tx('branch.upg.more', { station: tx(`branch.station.${branchStation(this.b, id.slice(5)).id}`) });
    return tx(`branch.upg.${id}`);
  }

  private frame(x: number, y: number, fill: number, parts: Phaser.GameObjects.GameObject[]): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-CARD_W / 2 - 3, -CARD_H / 2 - 3, CARD_W + 6, CARD_H + 6, 20);
    g.fillStyle(fill, 1).fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 18);
    g.lineStyle(2, shade(fill, 1.5), 1).strokeRoundedRect(-CARD_W / 2 + 5, -CARD_H / 2 + 5, CARD_W - 10, CARD_H - 10, 14);
    const c = this.add.container(x, y, [g, ...parts]).setSize(CARD_W, CARD_H);
    c.setInteractive({ useHandCursor: true }).on('pointerdown', () => pressPop(this, c, 0.95));
    return c;
  }

  private upgradeCard(id: string, max: number, x: number, y: number): void {
    const save = getSave();
    const lvl = save.branches[this.b].upgrades[id] ?? 0;
    const cost = branchUpgradeCost(this.b, id, lvl);
    const afford = cost !== null && save.coins >= cost;
    const parts: Phaser.GameObjects.GameObject[] = [
      text(this, -CARD_W / 2 + 20, -26, this.upgradeName(id), 26, '#ffffff', true).setOrigin(0, 0.5),
    ];
    for (let i = 0; i < max; i++) parts.push(this.add.circle(-CARD_W / 2 + 32 + i * 30, 22, 10, i < lvl ? 0x5ee07a : 0x2a1430).setStrokeStyle(2, 0xffffff, 0.6));
    if (cost === null) parts.push(text(this, CARD_W / 2 - 70, 22, tx('branch.upg.max'), 26, TXT.good, true));
    else {
      parts.push(this.add.image(CARD_W / 2 - 130, 22, 'coin').setDisplaySize(30, 30));
      parts.push(text(this, CARD_W / 2 - 66, 22, cost.toLocaleString(), 26, afford ? TXT.gold : TXT.bad, true));
    }
    const c = this.frame(x, y, cost === null ? COLORS.indigo : COLORS.panel, parts);
    if (cost !== null && !afford) c.setAlpha(0.65);
    c.on('pointerup', () => {
      const next = buyBranchUpgrade(getSave(), this.b, id);
      if (!next) { sfx('reject'); return; }
      updateSave(() => next);
      sfx('coin');
      burst(this, c.x, c.y, 14);
      this.time.delayedCall(200, () => this.scene.restart({ branch: this.b, tab: this.tab }));
    });
  }

  private decorCard(d: DecorDef, x: number, y: number): void {
    const save = getSave();
    const br = save.branches[this.b];
    const owned = br.decor.owned.includes(d.id);
    const on = br.decor.equipped[d.spot] === d.id;
    const cost = branchDecorCost(this.b, d.id);
    const afford = save.coins >= cost;
    const parts: Phaser.GameObjects.GameObject[] = [
      fit(this.add.image(-CARD_W / 2 + 64, 0, d.id), 96, 96),
      text(this, 60, -24, `${t(`decor.${d.spot}` as TextKey)} +${Math.round(d.power * 100)}%`, 24, on ? TXT.main : TXT.gold, true),
    ];
    if (on) parts.push(text(this, 60, 24, tx('branch.decor.using'), 26, TXT.main, true));
    else if (owned) parts.push(text(this, 60, 24, tx('branch.decor.equip'), 26, TXT.main, true));
    else {
      parts.push(this.add.image(0, 24, 'coin').setDisplaySize(28, 28));
      parts.push(text(this, 70, 24, cost.toLocaleString(), 26, afford ? TXT.gold : TXT.bad, true));
    }
    const c = this.frame(x, y, on ? COLORS.lettuce : owned ? COLORS.indigo : COLORS.panel, parts);
    if (!owned && !afford) c.setAlpha(0.65);
    c.on('pointerup', () => {
      const s = getSave();
      if (on) return;
      const next = owned ? equipBranchDecor(s, this.b, d.id) : buyBranchDecor(s, this.b, d.id);
      if (!next) { sfx('reject'); return; }
      updateSave(() => next);
      sfx('coin');
      burst(this, c.x, c.y, 14);
      this.time.delayedCall(200, () => this.scene.restart({ branch: this.b, tab: this.tab }));
    });
  }
}
