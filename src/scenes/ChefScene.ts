import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { EYE_COLORS, HAIR_COLORS, type ChefConfig, type ChefPose } from '../core/chef';
import { getSave, updateSave } from '../saveStore';
import { syncShop } from '../net/ranking';
import { fit } from '../view/art';
import { chefTexture, queueChefArt } from '../view/chef';
import { button, COLORS, text, TXT } from '../view/ui';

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
import { t, type TextKey } from '../i18n';

const tx = (k: string) => t(k as TextKey);
const POSES: ChefPose[] = ['stand', 'cook', 'trophy', 'shock'];
const TUT_KEYS = ['chef.tut1', 'chef.tut2', 'chef.tut3', 'chef.tut4', 'chef.tut5'] as const;
/** Where the tutorial hand points at each step (gender row, hair grid, hair colours, eye colours, save). */
const TUT_AT = [
  { x: 815, y: 180 },
  { x: 845, y: 330 },
  { x: 890, y: 510 },
  { x: 885, y: 600 },
  { x: 1140, y: 52 },
] as const;

interface ChefData {
  cfg?: ChefConfig;
  pose?: ChefPose;
  /** First-visit guided tour: step index 0..4 (see TUT_KEYS). */
  tutStep?: number;
}

/** "แต่งเชฟของฉัน": gender, hairstyle, hair and eye colour, previewed live on the standing pose. */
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
    this.tutStep = data.tutStep ?? -1;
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
    bg.fillGradientStyle(0x3d2c74, 0x3d2c74, COLORS.nightDeep, COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.fillStyle(COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    bg.fillStyle(COLORS.sky, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 200, 52, tx('chef.title'), 42, '#ffffff', true).setOrigin(0, 0.5);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Profile'), { w: 130, h: 70, size: 30, fill: 0xffffff });
    button(this, 1140, 52, tx('chef.save'), () => this.save(), { w: 200, h: 76, size: 34, fill: COLORS.lettuce });

    // left: the chef, big; tapping cycles the contest poses
    bg.fillStyle(COLORS.ink, 1).fillRoundedRect(56, 126, 520, 560, 26);
    bg.fillStyle(COLORS.panel, 1).fillRoundedRect(60, 130, 512, 552, 22);
    const pic = this.add.image(316, 400, chefTexture(this, this.cfg, this.pose));
    fit(pic, 470, 520);
    text(this, 316, 660, tx('chef.tapPose'), 22, TXT.soft, true);
    this.add.zone(316, 400, 500, 540).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      const next = POSES[(POSES.indexOf(this.pose) + 1) % POSES.length];
      this.scene.restart({ cfg: this.cfg, pose: next, tutStep: this.tutStep });
    });

    // right: gender, hairstyles, colours
    const label = (y: number, k: string) => text(this, 640, y, tx(k), 28, TXT.gold, true).setOrigin(0, 0.5);
    label(138, 'chef.gender');
    button(this, 720, 180, tx('chef.genderF'), () => this.pick(0, { gender: 'f' }), { w: 170, h: 64, size: 28, fill: this.cfg.gender === 'f' ? COLORS.tomato : 0xffffff });
    button(this, 910, 180, tx('chef.genderM'), () => this.pick(0, { gender: 'm' }), { w: 170, h: 64, size: 28, fill: this.cfg.gender === 'm' ? COLORS.tomato : 0xffffff });

    label(248, 'chef.hair');
    for (let i = 0; i < 8; i++) {
      const x = 660 + (i % 4) * 140;
      const y = 310 + Math.floor(i / 4) * 130;
      const mini = this.add.image(x, y, chefTexture(this, { ...this.cfg, hairStyle: i }, 'stand'));
      fit(mini, 104, 118);
      if (this.cfg.hairStyle === i) {
        const ring = this.add.graphics();
        ring.lineStyle(6, COLORS.mustard, 1).strokeRoundedRect(x - 62, y - 62, 124, 124, 18);
      }
      this.add.zone(x, y, 130, 122).setInteractive({ useHandCursor: true }).on('pointerup', () => this.pick(1, { hairStyle: i }));
    }

    label(462, 'chef.hairColor');
    this.swatches(HAIR_COLORS, 600, 510, 62, 21, this.cfg.hairColor, (c) => this.pick(2, { hairColor: c }));
    label(552, 'chef.eyeColor');
    this.swatches(EYE_COLORS, 660, 600, 68, 21, this.cfg.eyeColor, (c) => this.pick(3, { eyeColor: c }));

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
