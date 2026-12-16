import Phaser from 'phaser';
import { sfx } from '../audio';
import { BRANCHES, BRANCH_IDS, type BranchId } from '../core/branch/data';
import { branchGateOpen, branchListOrder, branchStars, buyBranch } from '../core/branch/progress';
import { t, type TextKey } from '../i18n';
import { playMusic } from '../music';
import { getSave, updateSave } from '../saveStore';
import { listCards } from '../view/branchLayout';
import { W } from '../view/layout';
import { centerView, edges, FULL } from '../view/screen';
import { burst, button, COLORS, nightBg, panel, shade, text, TXT } from '../view/ui';
import { coinBadge } from './MenuScene';
import { dropBranchArtWhenLeaving } from '../view/branchArt';
import { RASTER } from '../view/art';

const tx = (k: string, vars?: Record<string, string | number>) => t(k as TextKey, vars);

const CARD_H = 430;
/** A colour per branch for its card. */
const TINT: Record<BranchId, number> = { beach: 0x2aa6c9, kyoto: 0xb8344a, rooftop: 0x3a3a7a, amphawa: 0x3f8f4a, isekai: 0x7a48b8 };

/** Thai has no spaces between words: break a line at any word, so a long run stays inside a narrow card. */
function wrapWords(width: number): (s: string, label: Phaser.GameObjects.Text) => string[] {
  return (s, label) => {
    const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: 'word' }) => { segment(t: string): Iterable<{ segment: string }> } }).Segmenter;
    const words = Seg ? Array.from(new Seg('th', { granularity: 'word' }).segment(s), (x) => x.segment) : s.split(/(?= )/);
    const lines = [''];
    for (const w of words) {
      const longer = lines[lines.length - 1] + w;
      // a closing mark never starts a line
      if (/[\p{L}\p{N}]/u.test(w) && label.context.measureText(longer.trim()).width > width) lines.push(w);
      else lines[lines.length - 1] = longer;
    }
    return lines.map((l) => l.trim()).filter((l) => l.length > 0);
  };
}

/** The branches: locked (needs a main level), for sale, or open with its stars. */
export class BranchListScene extends Phaser.Scene {
  constructor() {
    super('BranchList');
  }

  /** Each card shows its branch's picture; they load here and are freed with the other branch pictures. */
  preload(): void {
    for (const b of BRANCH_IDS) {
      const key = `br_${b}_bg`;
      if (RASTER[key] && !this.textures.exists(key)) this.load.image(key, `assets/${key}.webp`);
    }
  }

  create(): void {
    centerView(this);
    playMusic('menu');
    const save = getSave();
    const L = edges(this).left;
    nightBg(this, 420);
    const head = this.add.graphics();
    head.fillStyle(COLORS.nightDeep, 0.95).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    head.fillStyle(COLORS.tomato, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 180, 52, tx('branch.listTitle'), 44, '#ffffff', true).setOrigin(0, 0.5);
    button(this, L + 90, 50, t('common.back'), () => {
      dropBranchArtWhenLeaving(this, 'Menu');
      this.scene.start('Menu');
    }, { w: 130, h: 70, size: 30, fill: 0xffffff });
    coinBadge(this, save.coins);
    text(this, W / 2, 680, tx('branch.coinsNote'), 22, TXT.soft);
    const order = branchListOrder(save);
    const cards = listCards(order.length, edges(this).right - L);
    order.forEach((b, i) => this.card(b, cards[i].x, 390, cards[i].w));
  }

  private card(b: BranchId, x: number, y: number, cardW: number): void {
    const save = getSave();
    const br = save.branches[b];
    const def = BRANCHES[b];
    const gate = branchGateOpen(save, b);
    const fill = br.unlocked ? TINT[b] : gate ? shade(TINT[b], 0.7) : 0x3a3456;
    const g = this.add.graphics();
    g.fillStyle(COLORS.ink, 1).fillRoundedRect(-cardW / 2 - 3, -CARD_H / 2 - 3, cardW + 6, CARD_H + 6, 24);
    g.fillStyle(fill, 1).fillRoundedRect(-cardW / 2, -CARD_H / 2, cardW, CARD_H, 22);
    g.lineStyle(2, shade(fill, 1.5), 1).strokeRoundedRect(-cardW / 2 + 6, -CARD_H / 2 + 6, cardW - 12, CARD_H - 12, 18);
    const parts: Phaser.GameObjects.GameObject[] = [g];
    // the branch's own picture fills the card, darker while it is not open
    const bgKey = `br_${b}_bg`;
    if (this.textures.exists(bgKey)) {
      const img = this.add.image(0, 0, bgKey);
      img.setScale(Math.max((cardW - 8) / img.width, (CARD_H - 8) / img.height));
      const mask = this.make.graphics({}, false).fillStyle(0xffffff).fillRoundedRect(x - cardW / 2 + 4, y - CARD_H / 2 + 4, cardW - 8, CARD_H - 8, 19);
      img.setMask(mask.createGeometryMask());
      const shadeG = this.add.graphics();
      shadeG.fillStyle(0x140d24, br.unlocked ? 0.25 : 0.6).fillRoundedRect(-cardW / 2 + 4, -CARD_H / 2 + 4, cardW - 8, CARD_H - 8, 19);
      // a dark band behind the words so they read over the picture
      shadeG.fillStyle(0x140d24, 0.55).fillRect(-cardW / 2 + 4, -CARD_H / 2 + 14, cardW - 8, 62);
      shadeG.fillStyle(0x140d24, 0.55).fillRect(-cardW / 2 + 4, 0, cardW - 8, 84);
      parts.push(img, shadeG);
    }
    parts.push(text(this, 0, -CARD_H / 2 + 44, tx(`branch.name.${b}`), 30, '#ffffff', true).setStroke('#2a1430', 6));
    parts.push(text(this, 0, 42, tx(`branch.gimmick.${def.gimmick}`), 17, '#ffffff', true).setStroke('#2a1430', 4).setWordWrapCallback(wrapWords(cardW - 20)).setAlign('center'));
    let label: string;
    let onTap: () => void;
    if (br.unlocked) {
      label = tx('branch.open', { n: branchStars(br) });
      onTap = () => this.scene.start('BranchHub', { branch: b });
    } else if (gate) {
      label = tx('branch.buy', { n: def.cost.toLocaleString() });
      onTap = () => this.confirm(b);
    } else {
      label = tx('branch.locked', { n: def.unlockLevel });
      onTap = () => sfx('reject');
    }
    const c = this.add.container(x, y, parts).setSize(cardW, CARD_H);
    const btn = button(this, x, y + CARD_H / 2 - 56, label, onTap, {
      w: cardW - 40, h: 70, size: br.unlocked ? 30 : 22, fill: br.unlocked ? COLORS.lettuce : gate ? COLORS.mustard : COLORS.grey,
    });
    if (!br.unlocked && !gate) btn.setAlpha(0.8);
    c.setInteractive({ useHandCursor: true }).on('pointerup', onTap);
  }

  private confirm(b: BranchId): void {
    const save = getSave();
    const cost = BRANCHES[b].cost;
    const layer = this.add.container(0, 0).setDepth(100);
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.6).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.setInteractive(new Phaser.Geom.Rectangle(FULL.x, FULL.y, FULL.w, FULL.h), Phaser.Geom.Rectangle.Contains);
    const short = save.coins < cost;
    layer.add([bg, panel(this, W / 2, 360, 680, 360),
      text(this, W / 2, 250, tx('branch.confirmTitle', { name: tx(`branch.name.${b}`) }), 44, TXT.gold, true),
      text(this, W / 2, 330, tx('branch.confirmBody', { n: cost.toLocaleString(), have: save.coins.toLocaleString() }), 28, short ? TXT.bad : '#ffffff', true),
      button(this, W / 2 - 150, 450, t('common.back'), () => layer.destroy(), { w: 240, h: 80, size: 30, fill: 0xffffff }),
      button(this, W / 2 + 150, 450, short ? tx('branch.short') : tx('branch.confirmYes'), () => {
        const next = buyBranch(getSave(), b);
        if (!next) { sfx('reject'); return; }
        updateSave(() => ({ ...next, syncPending: true }));
        sfx('coin');
        burst(this, W / 2, 360, 24);
        this.time.delayedCall(300, () => this.scene.start('BranchHub', { branch: b }));
      }, { w: 240, h: 80, size: short ? 24 : 30, fill: short ? COLORS.grey : COLORS.lettuce })]);
  }
}
