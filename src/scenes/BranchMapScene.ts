import Phaser from 'phaser';
import { bossRule } from '../core/branch/bosses';
import type { BranchId } from '../core/branch/data';
import { createShow, showName, showTarget } from '../core/branch/isekai/show';
import { SHOW_ART } from '../view/isekai/showView';
import { branchLevelSpec } from '../core/branch/levels';
import { branchOpenLevel } from '../core/branch/progress';
import { STAR_RATIOS } from '../core/config';
import { t, type TextKey } from '../i18n';
import { getSave } from '../saveStore';
import { branchImage, dropBranchArtWhenLeaving } from '../view/branchArt';
import { H, W } from '../view/layout';
import { centerView, edges, FULL } from '../view/screen';
import { button, COLORS, panel, text, TXT } from '../view/ui';
import { coinBadge } from './MenuScene';
import { LevelTiles } from '../view/levelTiles';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

/** One branch's endless level map (laid out like the main LevelMap). */
export class BranchMapScene extends Phaser.Scene {
  private b: BranchId = 'beach';
  private dragDist = 0;
  private rules: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('BranchMap');
  }

  init(data: { branch: BranchId }): void {
    this.b = data.branch;
    this.rules = null;
  }

  private go(scene: string, data: object): void {
    dropBranchArtWhenLeaving(this, scene);
    this.scene.start(scene, data);
  }

  create(): void {
    centerView(this);
    const L = edges(this).left;
    const save = getSave();
    const br = save.branches[this.b];
    const open = branchOpenLevel(br);
    const shown = open + 1;
    branchImage(this, W / 2, H / 2, `br_${this.b}_bg`, FULL.w, FULL.h);
    this.add.graphics().fillStyle(0x1a1430, 0.55).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    // Virtualised like the main map (see view/levelTiles): only nearby tiles exist.
    const tiles = new LevelTiles(this, {
      shown,
      unlocked: open,
      stars: (l) => br.stars[l] ?? 0,
      color: (l, isOpen, stars) => (!isOpen ? 0x2e2850 : branchLevelSpec(this.b, l).boss !== null ? 0xd6336c : stars > 0 ? 0x6a4fd0 : COLORS.tomato),
      onOpen: (level) => {
        if (this.dragDist > 12 || this.rules) return;
        this.showRules(level);
      },
    });
    const head = this.add.graphics().setDepth(50);
    head.fillStyle(COLORS.nightDeep, 0.95).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    head.fillStyle(COLORS.tomato, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 180, 52, tx('branch.mapTitle', { name: tx(`branch.name.${this.b}`) }), 40, '#ffffff', true).setOrigin(0, 0.5).setDepth(51);
    button(this, L + 90, 50, t('common.back'), () => this.go('BranchHub', { branch: this.b }), { w: 130, h: 70, size: 30, fill: 0xffffff }).setDepth(51);
    coinBadge(this, save.coins).setDepth(101);

    this.input.on('pointerdown', () => { this.dragDist = 0; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || this.rules) return;
      const dy = p.y - p.prevPosition.y;
      this.dragDist += Math.abs(dy);
      tiles.dragBy(dy);
    });
  }

  private showRules(level: number): void {
    const spec = branchLevelSpec(this.b, level);
    const boss = spec.boss !== null;
    // a branch's own boss takes a line of his own: the rows above it move up
    const own = spec.boss && bossRule(this.b, spec.boss);
    const show = showName(spec);
    const up = own || show ? 36 : 0;
    const best = getSave().branches[this.b].stars[level] ?? 0;
    const layer = this.add.container(0, 0).setDepth(200);
    const dim = this.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x000000, 0.55).setOrigin(0).setInteractive();
    const name = tx(`branch.name.${this.b}`);
    // a show's stars are its own: one for feeding everybody, then coins against what he really pays
    const target = show ? showTarget(spec) : boss ? Math.round(spec.targetCoins * 1.5 / 5) * 5 : spec.targetCoins;
    const menu = spec.menu.map((d) => tx(`branch.dish.${d}`)).join(' · ');
    // what each star asks for: the target for one, 1.5x it for two, and the third a clean round on top
    const rows: [number, string][] = show
      ? [
          [1, tx('branch.boss.rule.one', { goal: tx(`branch.boss.${show}.goal`, { n: createShow(show).total }) })],
          [2, tx('branch.boss.rule.two', { n: target })],
          [3, tx('branch.boss.rule.three', { n: Math.round((target * 1.5) / 5) * 5 })],
        ]
      : [
          [1, tx('branch.rules.one', { n: target })],
          [2, tx('branch.rules.two', { n: Math.ceil(target * STAR_RATIOS[1]) })],
          [3, tx('branch.rules.three')],
        ];
    const rowObjs = rows.flatMap(([n, line], i) => {
      const y = H / 2 - 138 - up + i * 44;
      const objs: Phaser.GameObjects.GameObject[] = [];
      for (let k = 0; k < 3; k++) objs.push(this.add.image(W / 2 - 350 + k * 36, y, k < n ? 'star_on' : 'star_off').setDisplaySize(34, 34).setAlpha(k < n ? 1 : 0.35));
      objs.push(text(this, W / 2 - 258, y, line, 29, best >= n ? TXT.good : '#ffffff', true).setOrigin(0, 0.5));
      if (best >= n) objs.push(text(this, W / 2 + 380, y, '✓', 36, TXT.good, true));
      return objs;
    });
    const title = text(this, W / 2, H / 2 - 200 - up, tx('branch.rules.title', { name, n: level }), 42, boss ? TXT.gold : '#ffffff', true);
    const menuText = text(this, W / 2, H / 2 + 8, tx('branch.rules.menu', { list: menu }), 24, TXT.soft, true).setWordWrapWidth(780).setAlign('center');
    const bossName = show ?? own?.name;
    const hint = bossName ? [text(this, W / 2, H / 2 - 48, `${tx(`branch.boss.${bossName}.name`)}: ${tx(`branch.boss.${bossName}.hint`)}`, 27, TXT.pink, true)] : [];
    if (bossName) {
      // English runs longer: the title keeps off the boss's boat, and his line and the menu stay in their own rows
      title.setX(Math.min(W / 2, W / 2 + 170 - title.width / 2));
      for (const h of hint) h.setScale(Math.min(1, 780 / h.width));
      if (menuText.height > 75) menuText.setWordWrapWidth(940).setScale(780 / 940);
    }
    layer.add([dim, panel(this, W / 2, H / 2 - up / 2, 860, 520 + up), title,
      ...(show ? [
        this.add.image(W / 2 + 340, H / 2 - 290, `br_isekai_boss_${SHOW_ART[show]}_${show === 'dragon' ? 'menu' : 'ok'}`).setScale(0.28),
        ...hint,
      ] : own ? [
        this.add.image(W / 2 + 340, H / 2 - 290, `br_${this.b}_boss_${own.name}_ok`).setScale(0.28),
        ...hint,
      ] : boss ? [this.add.image(W / 2 + 340, H / 2 - 180, `boss_${spec.boss}_ok`).setScale(0.35)] : []),
      ...rowObjs,
      menuText,
    ]);
    for (let i = 0; i < 3; i++) layer.add(this.add.image(W / 2 + (i - 1) * 60, H / 2 + 76, i < best ? 'star_on' : 'star_off').setDisplaySize(50, 50));
    layer.add(button(this, W / 2 - 150, H / 2 + 170, t('common.back'), () => { layer.destroy(); this.rules = null; }, { w: 240, h: 80, size: 30, fill: 0xffffff }));
    layer.add(button(this, W / 2 + 150, H / 2 + 170, tx('branch.play'), () => this.go('Branch', { branch: this.b, level }), { w: 240, h: 80, size: 34, fill: COLORS.lettuce }));
    this.rules = layer;
  }
}
