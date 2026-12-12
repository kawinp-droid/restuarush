import Phaser from 'phaser';
import type { BranchId } from '../core/branch/data';
import { branchLevelSpec } from '../core/branch/levels';
import { branchOpenLevel } from '../core/branch/progress';
import { STAR_RATIOS } from '../core/config';
import { t, type TextKey } from '../i18n';
import { getSave } from '../saveStore';
import { fit } from '../view/art';
import { branchImage, dropBranchArtWhenLeaving } from '../view/branchArt';
import { H, W } from '../view/layout';
import { centerView, edges, FULL } from '../view/screen';
import { button, COLORS, panel, shade, text, TXT } from '../view/ui';
import { coinBadge } from './MenuScene';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

const COLS = 7;
const CELL = 160;
const TOP = 80;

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
    const list = this.add.container(0, 0);
    for (let l = 1; l <= shown; l++) {
      const x = W / 2 + ((l - 1) % COLS - (COLS - 1) / 2) * CELL;
      const y = TOP + 90 + Math.floor((l - 1) / COLS) * (CELL + 20);
      list.add(this.tile(x, y, l, l <= open, br.stars[l] ?? 0));
    }
    const head = this.add.graphics().setDepth(50);
    head.fillStyle(COLORS.nightDeep, 0.95).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    head.fillStyle(COLORS.tomato, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 180, 52, tx('branch.mapTitle', { name: tx(`branch.name.${this.b}`) }), 40, '#ffffff', true).setOrigin(0, 0.5).setDepth(51);
    button(this, L + 90, 50, t('common.back'), () => this.go('BranchHub', { branch: this.b }), { w: 130, h: 70, size: 30, fill: 0xffffff }).setDepth(51);
    coinBadge(this, save.coins).setDepth(101);

    const rows = Math.ceil(shown / COLS);
    const bottom = TOP + 90 + rows * (CELL + 20);
    const minY = Math.min(0, H - 60 - bottom);
    list.y = Math.max(minY, Math.min(0, H / 2 - (TOP + 90 + Math.floor((open - 1) / COLS) * (CELL + 20))));
    this.input.on('pointerdown', () => { this.dragDist = 0; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || this.rules) return;
      const dy = p.y - p.prevPosition.y;
      this.dragDist += Math.abs(dy);
      list.y = Phaser.Math.Clamp(list.y + dy, minY, 0);
    });
  }

  private tile(x: number, y: number, level: number, open: boolean, stars: number): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    const s = 128;
    const boss = branchLevelSpec(this.b, level).boss !== null;
    const f = open ? (boss ? 0xd6336c : stars > 0 ? 0x6a4fd0 : COLORS.tomato) : 0x2e2850;
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-s / 2 - 3, -s / 2 - 3, s + 6, s + 14, 28);
    g.fillStyle(shade(f, 0.6), 1).fillRoundedRect(-s / 2, -s / 2 + 8, s, s, 26);
    g.fillStyle(f, 1).fillRoundedRect(-s / 2, -s / 2, s, s, 26);
    const parts: Phaser.GameObjects.GameObject[] = [g];
    if (open) {
      parts.push(text(this, 0, -12, String(level), 52, '#ffffff', true));
      for (let i = 0; i < 3; i++) parts.push(this.add.image((i - 1) * 34, 36, i < stars ? 'star_on' : 'star_off').setDisplaySize(32, 32));
    } else parts.push(fit(this.add.image(0, -4, 'lock'), 56, 56));
    const c = this.add.container(x, y, parts).setSize(s, s + 6);
    if (open) {
      c.setInteractive({ useHandCursor: true });
      c.on('pointerup', () => {
        if (this.dragDist > 12 || this.rules) return;
        this.showRules(level);
      });
    }
    return c;
  }

  private showRules(level: number): void {
    const spec = branchLevelSpec(this.b, level);
    const boss = spec.boss !== null;
    const best = getSave().branches[this.b].stars[level] ?? 0;
    const layer = this.add.container(0, 0).setDepth(200);
    const dim = this.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x000000, 0.55).setOrigin(0).setInteractive();
    const name = tx(`branch.name.${this.b}`);
    const target = boss ? Math.round(spec.targetCoins * 1.5 / 5) * 5 : spec.targetCoins;
    const menu = spec.menu.map((d) => tx(`branch.dish.${d}`)).join(' · ');
    // what each star asks for: the target for one, 1.5x it for two, and the third a clean round on top
    const rows: [number, string][] = [
      [1, tx('branch.rules.one', { n: target })],
      [2, tx('branch.rules.two', { n: Math.ceil(target * STAR_RATIOS[1]) })],
      [3, tx('branch.rules.three')],
    ];
    const rowObjs = rows.flatMap(([n, line], i) => {
      const y = H / 2 - 138 + i * 44;
      const objs: Phaser.GameObjects.GameObject[] = [];
      for (let k = 0; k < 3; k++) objs.push(this.add.image(W / 2 - 350 + k * 36, y, k < n ? 'star_on' : 'star_off').setDisplaySize(34, 34).setAlpha(k < n ? 1 : 0.35));
      objs.push(text(this, W / 2 - 258, y, line, 29, best >= n ? TXT.good : '#ffffff', true).setOrigin(0, 0.5));
      if (best >= n) objs.push(text(this, W / 2 + 380, y, '✓', 36, TXT.good, true));
      return objs;
    });
    layer.add([dim, panel(this, W / 2, H / 2, 860, 520),
      text(this, W / 2, H / 2 - 200, tx('branch.rules.title', { name, n: level }), 42, boss ? TXT.gold : '#ffffff', true),
      ...(boss ? [this.add.image(W / 2 + 340, H / 2 - 180, `boss_${spec.boss}_ok`).setScale(0.35)] : []),
      ...rowObjs,
      text(this, W / 2, H / 2 + 8, tx('branch.rules.menu', { list: menu }), 24, TXT.soft, true).setWordWrapWidth(780).setAlign('center'),
    ]);
    for (let i = 0; i < 3; i++) layer.add(this.add.image(W / 2 + (i - 1) * 60, H / 2 + 76, i < best ? 'star_on' : 'star_off').setDisplaySize(50, 50));
    layer.add(button(this, W / 2 - 150, H / 2 + 170, t('common.back'), () => { layer.destroy(); this.rules = null; }, { w: 240, h: 80, size: 30, fill: 0xffffff }));
    layer.add(button(this, W / 2 + 150, H / 2 + 170, tx('branch.play'), () => this.go('Branch', { branch: this.b, level }), { w: 240, h: 80, size: 34, fill: COLORS.lettuce }));
    this.rules = layer;
  }
}
