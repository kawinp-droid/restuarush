import Phaser from 'phaser';
import { sfx } from '../audio';
import { CUTSCENES, cutsceneKeys, fill, isBranchCutscene, type CutsceneId, type Shot } from '../core/contest/cutscenes';
import { branchSongFile } from '../core/branch/songs';
import type { BranchId } from '../core/branch/data';
import { branchImage, dropBranchArtWhenLeaving } from '../view/branchArt';
import { contestSong, contestSongPitch } from '../core/contest/songs';
import { t, type TextKey } from '../i18n';
import { playSong } from '../music';
import { contestImage, dropContestArtOnClose, queueContestArt } from '../view/contestArt';
import { chefTexture, partnerChefCfg } from '../view/chef';
import type { ChefConfig, ChefPose } from '../core/chef';
import { getSave } from '../saveStore';
import { leavesContest } from '../view/contestArtKeys';
import { H, W } from '../view/layout';
import { centerView, edges, FULL } from '../view/screen';
import { burst, button, text } from '../view/ui';

export interface CutsceneData {
  id: CutsceneId;
  vars?: Record<string, string>;
  /** The duo partner's chef for `duo_partner` layers (defaults to the opposite-gender partner). */
  chefPartner?: ChefConfig;
  /** Where to go after the last panel, or on skip. */
  next: { scene: string; data?: object };
}

type Movable = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;

const TYPE_MS = 32;
const SLIDE_MS = 260;

/**
 * Comic-panel cutscene: each shot slides in as a framed panel, the panel zooms or pans, the
 * characters move over the background at their own pace, a speech box types itself out.
 * Tap: finish the text, then the next panel. "Skip" leaves at once.
 */
export class CutsceneScene extends Phaser.Scene {
  private d!: CutsceneData;
  private shots: Shot[] = [];
  private i = -1;
  private panel: Phaser.GameObjects.Container | null = null;
  private typing: { text: Phaser.GameObjects.Text; full: string; timer: Phaser.Time.TimerEvent } | null = null;
  private auto: Phaser.Time.TimerEvent | null = null;
  private leaving = false;

  constructor() {
    super('Cutscene');
  }

  init(data: CutsceneData): void {
    this.d = data;
    this.shots = CUTSCENES[data.id];
    this.i = -1;
    this.panel = null;
    this.typing = null;
    this.auto = null;
    this.leaving = false;
  }

  preload(): void {
    queueContestArt(this, cutsceneKeys(this.d.id, this.d.vars));
  }

  create(): void {
    centerView(this);
    if (isBranchCutscene(this.d.id)) playSong(branchSongFile(this.d.id.slice(7) as BranchId));
    else playSong(contestSong({ screen: 'cutscene', cutscene: this.d.id }), contestSongPitch({ screen: 'cutscene', cutscene: this.d.id }));
    this.add.rectangle(FULL.x, FULL.y, FULL.w, FULL.h, 0x120a1c).setOrigin(0);
    const { right: R } = edges(this);
    button(this, R - 90, 46, t('contest.skip' as TextKey), () => this.leave(), { w: 150, h: 64, size: 28, fill: 0xffffff }).setDepth(100);
    this.input.on('pointerup', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length > 0) return; // the skip button
      this.tap();
    });
    this.nextShot();
  }

  private tap(): void {
    if (this.typing) {
      this.finishTyping();
      return;
    }
    this.nextShot();
  }

  private nextShot(): void {
    if (this.leaving) return;
    this.auto?.remove();
    this.finishTyping();
    this.i += 1;
    if (this.i >= this.shots.length) {
      this.leave();
      return;
    }
    const old = this.panel;
    if (old) this.tweens.add({ targets: old, x: -W, duration: SLIDE_MS, ease: 'Quad.In', onComplete: () => old.destroy() });
    this.panel = this.build(this.shots[this.i]);
    // a panel waits for a tap after its time, plus the time to read its text
    const s = this.shots[this.i];
    const words = s.say ? this.say(s).length * TYPE_MS : 0;
    this.auto = this.time.delayedCall(s.sec * 1000 + Math.max(0, words - s.sec * 500), () => this.nextShot());
  }

  /** A picture of this cutscene (branch pictures cover their box the branch way). */
  private image(x: number, y: number, key: string, w: number, h: number): Movable {
    if (key.startsWith('duo_partner')) {
      const pose: ChefPose = key === 'duo_partner_intro' ? 'as_intro' : 'as_stand';
      const pk = chefTexture(this, this.d.chefPartner ?? partnerChefCfg(getSave().chef), pose);
      return contestImage(this, x, y, pk, w, h) as unknown as Movable;
    }
    const pic = isBranchCutscene(this.d.id) ? branchImage(this, x, y, key, w, h) : contestImage(this, x, y, key, w, h);
    return pic as unknown as Movable;
  }

  private say(s: Shot): string {
    return fill(t(s.say!.textKey as TextKey), this.d.vars ?? {});
  }

  /** One comic panel: a framed window holding the background, the layers and the speech box. */
  private build(s: Shot): Phaser.GameObjects.Container {
    const vars = this.d.vars ?? {};
    const PW = 1180, PH = 640;
    const panel = this.add.container(W + PW, H / 2 + 10);
    // the picture inside the frame, centred on the panel; zoomed and panned as a whole
    const view = this.add.container(0, 0);
    const bg = this.image(0, 0, fill(s.bg, vars), PW + 120, PH + 80);
    const layers = this.add.container(0, 0);
    view.add([bg, layers]);
    for (const l of s.layers) {
      const key = fill(l.key, vars);
      const start = l.from ?? l.to;
      const img = this.image(start.x - W / 2, start.y - H / 2, key, l.w, l.h);
      if (l.stretch && img instanceof Phaser.GameObjects.Image) img.setDisplaySize(l.w, l.h);
      layers.add(img);
      const bob = () => { if (l.bob) this.tweens.add({ targets: img, y: img.y - 10, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); };
      if (l.from) {
        // a walk: a little hop each step on the way in
        // relative to the picture's own fitted scale (a real picture is not at scale 1)
        const sx = img.scaleX, sy = img.scaleY;
        const steps = this.tweens.add({ targets: img, scaleY: sy * 0.96, duration: 140, yoyo: true, repeat: -1 });
        this.tweens.add({
          targets: img, x: l.to.x - W / 2, y: l.to.y - H / 2, duration: 900, delay: SLIDE_MS + (l.delay ?? 0) * 1000, ease: 'Quad.Out',
          onComplete: () => { steps.stop(); img.setScale(sx, sy); bob(); },
        });
      } else bob();
    }
    // the frame: a mask cuts the view to the panel, a thick ink border around it
    const shape = this.make.graphics({}, false);
    view.setMask(shape.createGeometryMask());
    const frame = this.add.graphics();
    frame.lineStyle(14, 0x1b1028, 1).strokeRoundedRect(-PW / 2, -PH / 2, PW, PH, 18);
    frame.lineStyle(4, 0xffffff, 0.85).strokeRoundedRect(-PW / 2 + 9, -PH / 2 + 9, PW - 18, PH - 18, 12);
    panel.add([view, frame]);
    // the mask follows the panel as it slides
    const syncMask = () => {
      shape.clear().fillStyle(0xffffff).fillRoundedRect(panel.x - PW / 2, panel.y - PH / 2, PW, PH, 18);
    };
    syncMask();
    this.events.on('update', syncMask);
    panel.once('destroy', () => { this.events.off('update', syncMask); shape.destroy(); });

    this.tweens.add({ targets: panel, x: W / 2, duration: SLIDE_MS, ease: 'Quad.Out' });
    if (s.camera) {
      view.setScale(s.camera.zoomFrom);
      this.tweens.add({ targets: view, scale: s.camera.zoomTo, duration: s.sec * 1000, ease: 'Sine.Out' });
      if (s.camera.panX) {
        this.tweens.add({ targets: bg, x: s.camera.panX, duration: s.sec * 1000, ease: 'Sine.InOut' });
        this.tweens.add({ targets: layers, x: s.camera.panX * 1.5, duration: s.sec * 1000, ease: 'Sine.InOut' });
      }
    }
    if (s.fx) this.effects(s, panel, PW, PH);
    if (s.say) this.speech(panel, s, PH);
    return panel;
  }

  private speech(panel: Phaser.GameObjects.Container, s: Shot, PH: number): void {
    const full = this.say(s);
    const caption = !s.say!.who;
    const bw = caption ? 900 : 980, bh = 120;
    const y = PH / 2 - bh / 2 - 26;
    const box = this.add.graphics();
    box.fillStyle(0x1b1028, 1).fillRoundedRect(-bw / 2 - 5, y - bh / 2 - 5, bw + 10, bh + 10, 22);
    box.fillStyle(caption ? 0xffd23f : 0xffffff, 1).fillRoundedRect(-bw / 2, y - bh / 2, bw, bh, 18);
    const parts: Phaser.GameObjects.GameObject[] = [box];
    if (!caption) {
      const tag = text(this, -bw / 2 + 24, y - bh / 2 - 6, t(s.say!.who as TextKey), 24, '#ffffff', true).setOrigin(0, 0.5);
      tag.setBackgroundColor('#d6336c').setPadding(12, 4, 12, 4);
      parts.push(tag);
    }
    const line = text(this, 0, y, '', caption ? 40 : 34, '#2a1430', true).setStroke('#2a1430', 0).setWordWrapWidth(bw - 40).setAlign('center');
    parts.push(line);
    const holder = this.add.container(0, 0, parts).setScale(0.6).setAlpha(0);
    panel.add(holder);
    this.tweens.add({ targets: holder, scale: 1, alpha: 1, duration: 220, delay: SLIDE_MS, ease: 'Back.Out' });
    let n = 0;
    const chars = [...full];
    const timer = this.time.addEvent({
      delay: TYPE_MS, paused: true, repeat: chars.length - 1,
      callback: () => {
        n += 1;
        line.setText(chars.slice(0, n).join(''));
        if (n >= chars.length) this.typing = null;
      },
    });
    this.time.delayedCall(SLIDE_MS, () => { timer.paused = false; });
    this.typing = { text: line, full, timer };
  }

  private finishTyping(): void {
    if (!this.typing) return;
    this.typing.timer.remove();
    this.typing.text.setText(this.typing.full);
    this.typing = null;
  }

  private effects(s: Shot, panel: Phaser.GameObjects.Container, PW: number, PH: number): void {
    const cam = this.cameras.main;
    for (const fx of s.fx ?? []) {
      if (fx === 'shake') this.time.delayedCall(SLIDE_MS + 150, () => cam.shake(320, 0.012));
      if (fx === 'flash') this.time.delayedCall(SLIDE_MS + 100, () => { cam.flash(320, 255, 255, 255); sfx('win'); });
      if (fx === 'confetti') {
        for (let k = 0; k < 5; k++) this.time.delayedCall(SLIDE_MS + k * 260, () => burst(this, W / 2 - 420 + Math.random() * 840, 120 + Math.random() * 120, 22));
      }
      if (fx === 'fireworks') {
        for (let k = 0; k < 6; k++) {
          this.time.delayedCall(SLIDE_MS + 400 + k * 330, () => {
            burst(this, W / 2 - 480 + Math.random() * 960, 90 + Math.random() * 220, 30, [0xffd23f, 0xff5d6c, 0x7fd6ff, 0xb48cff]);
            sfx('coin');
          });
        }
      }
      if (fx === 'spotlight') {
        // darkness around a round pool of light that tightens onto the centre
        const dark = this.add.graphics();
        dark.fillStyle(0x000000, 0.62).fillRect(-PW / 2, -PH / 2, PW, PH);
        const hole = this.make.graphics({}, false);
        const mask = hole.createGeometryMask();
        mask.invertAlpha = true;
        dark.setMask(mask);
        panel.add(dark);
        const r = { v: 520 };
        const draw = () => hole.clear().fillStyle(0xffffff).fillCircle(panel.x, panel.y - 40, r.v);
        draw();
        this.events.on('update', draw);
        panel.once('destroy', () => { this.events.off('update', draw); hole.destroy(); });
        this.tweens.add({ targets: r, v: 230, duration: 900, delay: SLIDE_MS, ease: 'Sine.Out' });
      }
    }
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.auto?.remove();
    sfx('tap');
    this.cameras.main.fadeOut(220, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (isBranchCutscene(this.d.id)) dropBranchArtWhenLeaving(this, this.d.next.scene);
      else if (leavesContest(this.d.next.scene)) dropContestArtOnClose(this);
      this.scene.start(this.d.next.scene, this.d.next.data ?? {});
    });
  }
}
