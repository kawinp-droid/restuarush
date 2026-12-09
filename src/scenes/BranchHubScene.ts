import Phaser from 'phaser';
import type { BranchId } from '../core/branch/data';
import { BRANCHES } from '../core/branch/data';
import { branchStars, seeIntro } from '../core/branch/progress';
import { branchSongFile } from '../core/branch/songs';
import { t, type TextKey } from '../i18n';
import { playSong } from '../music';
import { getSave, updateSave } from '../saveStore';
import { branchImage, dropBranchArtWhenLeaving, loadBranchArt } from '../view/branchArt';
import { H, W } from '../view/layout';
import { centerView, edges, FULL } from '../view/screen';
import { button, COLORS, text, TXT } from '../view/ui';
import { coinBadge } from './MenuScene';
import type { CutsceneData } from './CutsceneScene';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

export interface BranchHubData { branch: BranchId }

/** One branch's front door: play, upgrades, decor, the opening again. Loads the branch's pictures. */
export class BranchHubScene extends Phaser.Scene {
  private b: BranchId = 'beach';

  constructor() {
    super('BranchHub');
  }

  init(data: BranchHubData): void {
    this.b = data.branch;
  }

  create(): void {
    centerView(this);
    const msg = text(this, W / 2, H / 2, tx('branch.loading'), 36, '#ffffff', true);
    loadBranchArt(this, this.b, (ok) => {
      msg.destroy();
      if (!ok) return this.offline();
      // the first visit after opening the branch plays its opening
      if (!getSave().branches[this.b].introSeen) {
        updateSave((s) => seeIntro(s, this.b));
        this.go('Cutscene', this.cutData());
        return;
      }
      this.hub();
    });
  }

  private cutData(): CutsceneData {
    return { id: `branch_${this.b}`, vars: { name: tx(`branch.name.${this.b}`) }, next: { scene: 'BranchHub', data: { branch: this.b } } };
  }

  private go(scene: string, data: object): void {
    dropBranchArtWhenLeaving(this, scene);
    this.scene.start(scene, data);
  }

  private hub(): void {
    playSong(branchSongFile(this.b));
    const save = getSave();
    const br = save.branches[this.b];
    const L = edges(this).left;
    branchImage(this, W / 2, H / 2, `br_${this.b}_bg`, FULL.w, FULL.h);
    this.add.graphics().fillStyle(0x1a1430, 0.45).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    text(this, W / 2, 90, tx(`branch.name.${this.b}`), 64, TXT.gold, true).setStroke('#2a1430', 12);
    text(this, W / 2, 152, tx('branch.hubStars', { n: branchStars(br) }), 30, '#ffffff', true).setStroke('#2a1430', 6);
    text(this, W / 2, 196, tx(`branch.gimmick.${BRANCHES[this.b].gimmick}`), 22, '#ffffff', true).setStroke('#2a1430', 6).setWordWrapWidth(900).setAlign('center');
    // the branch's customers along the bottom
    BRANCHES[this.b].customers.forEach((c, i) => branchImage(this, 170 + i * 120 + (i >= 2 ? 700 : 0), 590, `${c}_happy`, 150, 200));
    button(this, W / 2, 320, tx('branch.play'), () => this.go('BranchMap', { branch: this.b }), { w: 420, h: 96, size: 48, fill: COLORS.lettuce });
    button(this, W / 2 - 110, 430, tx('branch.shop'), () => this.go('BranchShop', { branch: this.b, tab: 'upgrades' }), { w: 205, h: 80, size: 30, fill: COLORS.mustard });
    button(this, W / 2 + 110, 430, tx('branch.decor'), () => this.go('BranchShop', { branch: this.b, tab: 'decor' }), { w: 205, h: 80, size: 30, fill: COLORS.tomato });
    button(this, W / 2, 530, tx('branch.replay'), () => this.go('Cutscene', this.cutData()), { w: 420, h: 70, size: 26, fill: COLORS.indigo });
    button(this, L + 90, 50, t('common.back'), () => this.go('BranchList', {}), { w: 130, h: 70, size: 30, fill: 0xffffff });
    coinBadge(this, save.coins);
  }

  private offline(): void {
    text(this, W / 2, 300, tx('branch.offline'), 40, '#ffffff', true);
    text(this, W / 2, 360, tx('branch.offlineSub'), 26, TXT.soft, true);
    button(this, W / 2, 470, 'OK', () => this.scene.restart({ branch: this.b }), { w: 220, h: 80, fill: COLORS.lettuce });
    button(this, edges(this).left + 90, 50, t('common.back'), () => this.go('BranchList', {}), { w: 130, h: 70, size: 30, fill: 0xffffff });
  }
}
