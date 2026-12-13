import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { EYE_COLORS, HAIR_COLORS, STYLE_OPTIONS, type ChefConfig, type ChefPose } from '../core/chef';
import { getSave, updateSave } from '../saveStore';
import { syncShop } from '../net/ranking';
import { fit } from '../view/art';
import { chefTexture, queueChefArt } from '../view/chef';
import { button, COLORS, text, TXT } from '../view/ui';
import { t, type TextKey } from '../i18n';

const tx = (k: string) => t(k as TextKey);
const POSES: ChefPose[] = ['stand', 'cook', 'trophy', 'shock'];
const TUT_KEYS = ['chef.tut1', 'chef.tut2', 'chef.tut3', 'chef.tut4', 'chef.tut5'] as const;
/** Where the tutorial hand points at each step (gender buttons, style cards, hair colours, eye colours, save). */
const TUT_AT = [
  { x: 940, y: 215 },
  { x: 340, y: 400 },
  { x: 950, y: 325 },
  { x: 960, y: 425 },
  { x: 1020, y: 622 },
] as const;
const STYLE_LABEL: Record<number, string> = {
  0: 'chef.stylePonytail', 1: 'chef.styleBob', 4: 'chef.styleSpiky', 7: 'chef.styleCrew',
};

/** The pointing glove, drawn once into a texture (same hand as the branch guides). */
function ensureHand(scene: Phaser.Scene): void {
  if (scene.textures.exists('tut_hand')) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const outline = (draw: (p: number) => void) => {
    g.fillStyle(COLORS.ink, 1);
    draw(4);
    g.fillStyle(0xffffff, 1);
    draw(0);
  };
  outline((p) => g.fillRoundedRect(20 - p, 2 - p, 22 + 2 * p, 58 + 2 * p, 11 + p));
  outline((p) => g.fillRoundedRect(8 - p, 40 - p, 62 + 2 * p, 52 + 2 * p, 18 + p));
  outline((p) => g.fillEllipse(10, 66, 22 + 2 * p, 34 + 2 * p));
  g.fillStyle(0xffffff, 1).fillRoundedRect(24, 30, 14, 30, 6);
  g.fillStyle(0xf1e8ff, 1).fillRoundedRect(14, 80, 52, 10, 5);
  g.lineStyle(3, COLORS.ink, 0.55);
  g.lineBetween(44, 52, 44, 66).lineBetween(56, 52, 56, 66);
  g.fillStyle(COLORS.tomato, 1).fillRoundedRect(10, 88, 58, 12, 6);
  g.generateTexture('tut_hand', 80, 104);
  g.destroy();
}

interface ChefData {
  cfg?: ChefConfig;
  pose?: ChefPose;
  /** First-visit guided tour: step index 0..4 (see TUT_KEYS). */
  tutStep?: number;
}

/** "แต่งเชฟของฉัน": pick from the two finished hairstyles of your gender on the stage, then colours. */
export class ChefScene extends Phaser.Scene {
  private cfg: ChefConfig = { ...getSave().chef };
  private pose: ChefPose = 'stand';
  private tutStep = -1;
  private tutHand: Phaser.GameObjects.Image | null = null;
  private tutRing: Phaser.GameObjects.Graphics | null = null;
  private tutHint: Phaser.GameObjects.Text | null = null;
  private tutGen = 0;

  constructor() {
    super('Chef');
  }

  init(data: ChefData): void {
    this.cfg = { ...(data.cfg ?? getSave().chef) };
    this.pose = data.pose ?? 'stand';
    // Phaser keeps the last init data when a scene is started without data: clearing it stops a
    // fresh visit (Profile button) from resurrecting the tutorial (or unsaved edits) from last time.
    (this.sys.settings as { data: unknown }).data = {};
    this.tutStep = data.tutStep ?? (getSave().chefSeen ? -1 : 0);
    this.tutHand = null;
    this.tutRing = null;
    this.tutHint = null;
  }

  preload(): void {
    queueChefArt(this);
  }

  create(): void {
    playMusic('menu');
    centerView(this);
    const L = edges(this).left;
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x4a3590, 0x4a3590, COLORS.nightDeep, COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.fillStyle(COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    bg.fillStyle(COLORS.sky, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, 640, 52, tx('chef.title'), 46, TXT.gold, true).setStroke('#2a1430', 10);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Profile'), { w: 130, h: 70, size: 30, fill: COLORS.sky });
    button(this, 1020, 622, tx('chef.save'), () => this.save(), { w: 340, h: 76, size: 34, fill: COLORS.lettuce });

    // spotlights wash over the stage panel
    bg.fillStyle(0xffe9a8, 0.13);
    bg.fillTriangle(96, 140, 210, 300, 330, 620);
    bg.fillTriangle(584, 140, 470, 300, 350, 620);

    const panel = (x: number, y: number, w: number, h: number) => {
      bg.fillStyle(COLORS.ink, 1).fillRoundedRect(x - 4, y - 4, w + 8, h + 8, 26);
      bg.fillStyle(COLORS.panel, 1).fillRoundedRect(x, y, w, h, 22);
      bg.lineStyle(5, COLORS.mustard, 0.9).strokeRoundedRect(x, y, w, h, 22);
    };
    const banner = (x: number, y: number, w: number, label: string) => {
      bg.fillStyle(0x3a1d2e, 1).fillRoundedRect(x - w / 2, y - 22, w, 44, 14);
      bg.lineStyle(4, COLORS.mustard, 1).strokeRoundedRect(x - w / 2, y - 22, w, 44, 14);
      text(this, x, y, label, 28, TXT.gold, true).setDepth(5);
    };
    panel(56, 120, 604, 560);
    banner(358, 120, 340, tx('chef.pickStyle'));

    // the podium the two style cards stand on
    bg.fillStyle(0x8a6220, 1).fillEllipse(358, 618, 470, 84);
    bg.fillStyle(0xc9932e, 1).fillEllipse(358, 606, 420, 64);

    // left: the two finished hairstyles of this gender, side by side on the podium
    const styles = STYLE_OPTIONS[this.cfg.gender];
    styles.forEach((style, i) => {
      const x = i === 0 ? 230 : 470;
      const selected = this.cfg.hairStyle === style;
      const card = this.add.graphics().setDepth(3);
      card.fillStyle(selected ? 0x6b4a9e : 0x2e2450, 1).fillRoundedRect(x - 100, 190, 200, 380, 22);
      card.lineStyle(selected ? 7 : 3, COLORS.mustard, selected ? 1 : 0.55).strokeRoundedRect(x - 100, 190, 200, 380, 22);
      const pic = this.add.image(x, 395, chefTexture(this, { ...this.cfg, hairStyle: style }, this.pose));
      pic.setDepth(4);
      if (!selected) pic.setAlpha(0.75);
      fit(pic, 180, 340);
      text(this, x, 638, tx(STYLE_LABEL[style]), 24, '#2a1430', true).setDepth(5);
      this.add.zone(x, 380, 210, 400).setDepth(6).setInteractive({ useHandCursor: true })
        .on('pointerup', () => this.cardTap(style));
    });
    text(this, 92, 400, '‹', 72, TXT.gold, true).setDepth(5);
    text(this, 624, 400, '›', 72, TXT.gold, true).setDepth(5);
    text(this, 358, 162, tx('chef.tapPose'), 22, TXT.soft, true).setDepth(5);

    // right: gender and colours
    panel(690, 120, 530, 430);
    banner(955, 120, 280, tx('chef.colorsTitle'));
    const label = (x: number, y: number, k: string) => text(this, x, y, tx(k), 26, TXT.gold, true).setOrigin(0, 0.5);
    label(730, 168, 'chef.gender');
    button(this, 815, 215, tx('chef.genderM'), () => this.pick(0, { gender: 'm' }), { w: 200, h: 64, size: 28, fill: this.cfg.gender === 'm' ? COLORS.tomato : 0xffffff });
    button(this, 1055, 215, tx('chef.genderF'), () => this.pick(0, { gender: 'f' }), { w: 200, h: 64, size: 28, fill: this.cfg.gender === 'f' ? COLORS.tomato : 0xffffff });
    label(730, 282, 'chef.hairColor');
    this.swatches(HAIR_COLORS, 745, 325, 52, 20, this.cfg.hairColor, (c) => this.pick(2, { hairColor: c }));
    label(730, 382, 'chef.eyeColor');
    this.swatches(EYE_COLORS, 780, 425, 60, 20, this.cfg.eyeColor, (c) => this.pick(3, { eyeColor: c }));

    if (this.tutStep >= 0) this.setupTut();
  }

  private swatches(colors: readonly string[], x0: number, y: number, step: number, r: number, picked: string, onPick: (c: string) => void): void {
    const g = this.add.graphics();
    colors.forEach((c, i) => {
      const x = x0 + i * step;
      g.fillStyle(0x2a1430, 1).fillCircle(x, y, r + 4);
      g.fillStyle(parseInt(c.slice(1), 16), 1).fillCircle(x, y, r);
      if (c === picked) g.lineStyle(5, 0xffffff, 1).strokeCircle(x, y, r + 7);
      this.add.zone(x, y, step - 8, step - 8).setInteractive({ useHandCursor: true }).on('pointerup', () => onPick(c));
    });
  }

  /** A control tap: in the tutorial only the pointed-at step accepts (others nudge), then advances. */
  private pick(step: number, patch: Partial<ChefConfig>): void {
    if (this.tutStep >= 0 && this.tutStep !== step) {
      this.nudgeTut();
      return;
    }
    this.scene.restart({ cfg: { ...this.cfg, ...patch }, pose: this.pose, tutStep: this.tutStep >= 0 ? step + 1 : -1 });
  }

  /** Tapping a style card: select it (outside the tutorial, tapping the selected card cycles the pose). */
  private cardTap(style: number): void {
    if (this.tutStep >= 0 && this.tutStep !== 1) {
      this.nudgeTut();
      return;
    }
    if (this.tutStep < 0 && style === this.cfg.hairStyle) {
      const next = POSES[(POSES.indexOf(this.pose) + 1) % POSES.length];
      this.scene.restart({ cfg: this.cfg, pose: next, tutStep: -1 });
      return;
    }
    this.scene.restart({ cfg: { ...this.cfg, hairStyle: style }, pose: this.pose, tutStep: this.tutStep >= 0 ? 2 : -1 });
  }

  /** First-visit tour: a hint bar along the foot (never over the controls), a pulsing ring and the glove. */
  private setupTut(): void {
    ensureHand(this);
    this.tutRing = this.add.graphics().setDepth(158);
    this.tutHand = this.add.image(0, 0, 'tut_hand').setOrigin(30 / 80, 4 / 104).setDepth(160);
    this.tutHint = text(this, 760, 672, '', 26, '#ffffff', true).setStroke('#2a1430', 8).setDepth(157);
    text(this, 1190, 672, t('tut.skip'), 22, TXT.soft, true).setDepth(157).setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.skipTut());
    this.showTutStep();
  }

  private showTutStep(): void {
    const at = TUT_AT[this.tutStep];
    this.tutHint?.setText(tx(TUT_KEYS[this.tutStep]));
    const hand = this.tutHand;
    const ring = this.tutRing;
    if (!hand || !ring) return;
    this.tutGen++;
    hand.setVisible(true).setAngle(-14).setPosition(at.x + 14, at.y + 24);
    this.tweens.add({ targets: hand, y: at.y + 40, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const gen = this.tutGen;
    const pulse = (): void => {
      this.tweens.addCounter({
        from: 18, to: 60, duration: 600,
        onUpdate: (tw) => {
          if (gen !== this.tutGen) return;
          const r = tw.getValue() ?? 0;
          ring.clear().lineStyle(5, 0xffffff, 1 - (r - 18) / 42).strokeCircle(at.x, at.y, r);
        },
        onComplete: () => {
          if (gen === this.tutGen) pulse();
        },
      });
    };
    pulse();
  }

  private skipTut(): void {
    this.tutStep = -1;
    this.tutGen++;
    this.tutHand?.setVisible(false);
    this.tutRing?.clear();
    this.tutHint?.setText('');
  }

  private nudgeTut(): void {
    if (!this.tutHand?.visible) return;
    this.tweens.add({ targets: this.tutHand, angle: { from: -8, to: 8 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => this.tutHand?.setAngle(-14) });
  }

  private save(): void {
    if (this.tutStep >= 0 && this.tutStep !== 4) {
      this.nudgeTut();
      return;
    }
    const cfg = this.cfg;
    updateSave((d) => ({ ...d, chef: cfg, chefSeen: true, syncPending: d.shopName !== null ? true : d.syncPending }));
    void syncShop();
    this.scene.start('Profile');
  }
}
