import Phaser from 'phaser';
import { sfx } from '../audio';
import { t } from '../i18n';
import { getSave } from '../saveStore';
import { chefKey, type ChefPose } from '../core/chef';
import { chefTexture, queueChefArt } from '../view/chef';
import { fit } from '../view/art';
import { H, W } from '../view/layout';
import { centerView } from '../view/screen';
import { button, COLORS, nightBg, setButtonEnabled, text, TXT } from '../view/ui';
import { versionOverlay } from './duoOverlays';
import type { DuoCarry } from './duoSession';

/** The room: its code, both players, and the พร้อม button. Moves to the kitchen once the host starts. */
export class DuoLobbyScene extends Phaser.Scene {
  private c!: DuoCarry;
  private partner!: Phaser.GameObjects.Container;
  private partnerKey = '';
  private status!: Phaser.GameObjects.Text;
  private readyBtn!: Phaser.GameObjects.Container;
  private ownPic: Phaser.GameObjects.Image | null = null;
  private partnerPic: Phaser.GameObjects.Image | null = null;
  private partnerCooked = false;
  private startBtn: Phaser.GameObjects.Container | null = null;
  private shownVersion = false;

  constructor() {
    super('DuoLobby');
  }

  init(c: DuoCarry): void {
    this.c = c;
    this.partnerKey = '';
    this.partnerPic = null;
    this.partnerCooked = false;
    this.startBtn = null;
    this.shownVersion = false;
  }

  preload(): void {
    queueChefArt(this);
  }

  create(): void {
    centerView(this);
    nightBg(this);
    const { session, code } = this.c;
    text(this, W / 2, 70, t('duo.title'), 48, TXT.gold, true);
    if (code) {
      text(this, W / 2, 140, t('duo.code'), 26, TXT.soft);
      text(this, W / 2, 210, code.split('').join(' '), 96, '#ffffff', true).setStroke('#2a1430', 10);
      if (session.seat === 'p1') text(this, W / 2, 285, t('duo.codeHint'), 24, TXT.soft);
    }
    const save = getSave();
    const poseOf = (p: 'stand' | 'cook'): ChefPose => (session.round === 3 ? (`as_${p}` as ChefPose) : p);
    // a gold podium under each chef, so both stand on it instead of floating over the backdrop
    const podium = this.add.graphics();
    for (const px of [W / 2 - 260, W / 2 + 260]) {
      podium.fillStyle(0x8a6220, 1).fillEllipse(px, 618, 270, 58);
      podium.fillStyle(0xc9932e, 1).fillEllipse(px, 606, 240, 46);
    }
    this.ownPic = this.add.image(W / 2 - 260, 605, chefTexture(this, save.chef, poseOf('stand'))).setOrigin(0.5, 1);
    fit(this.ownPic, 240, 320);
        this.ownPic.setOrigin(0.5, 1);
    text(this, W / 2 - 260, 632, save.shopName ?? t('duo.us'), 26, TXT.main, true);
    text(this, W / 2, 420, '+', 80, TXT.gold, true);
    this.partner = this.add.container(W / 2 + 260, 420);
    this.status = text(this, W / 2, 590, t('duo.waiting'), 28, TXT.gold, true);
    this.readyBtn = button(this, W / 2, 660, t('duo.ready'), () => {
      sfx('tap');
      session.ready();
      setButtonEnabled(this.readyBtn, false, COLORS.grey);
      this.status.setText(t('duo.readyWait'));
      if (this.ownPic) {
        this.ownPic.setTexture(chefTexture(this, save.chef, poseOf('cook')));
        fit(this.ownPic, 240, 320);
        this.ownPic.setOrigin(0.5, 1);
      }
    }, { w: 300, h: 84, size: 40, fill: COLORS.lettuce });
    setButtonEnabled(this.readyBtn, false, COLORS.grey);
    button(this, 120, H - 60, t('common.back'), () => {
      this.c.link?.close();
      this.scene.start('DuoHub');
    }, { w: 180, h: 70, size: 30, fill: 0xffffff });
  }

  update(_t: number, deltaMs: number): void {
    const s = this.c.session;
    s.tick(Math.min(deltaMs, 100) / 1000);
    if (s.phase === 'countdown' || s.phase === 'playing') {
      // the pair walk in as a team (All Star arena pictures, both chefs in their All Star outfits)
      this.scene.start('Cutscene', { id: 'duo_opening', chefPartner: s.partner.chef, next: { scene: 'Duo', data: this.c } });
      return;
    }
    if (s.phase === 'versionMismatch' && !this.shownVersion) {
      this.shownVersion = true;
      versionOverlay(this);
    }
    // a bot partner never sends HELLO, so it has no name yet: show the bot profile instead
    const p = s.withBot && !s.partner.name ? { ...s.partner, name: t('duo.botName') } : s.partner;
    const key = `${p.name}|${p.avatar}|${chefKey(p.chef)}`;
    if (p.name && key !== this.partnerKey) {
      this.partnerKey = key;
      this.partnerCooked = false;
      this.partner.removeAll(true);
      const pic = this.add.image(0, 185, chefTexture(this, p.chef, s.round === 3 ? 'as_stand' : 'stand')).setOrigin(0.5, 1);
      fit(pic, 240, 320);
      pic.setOrigin(0.5, 1);
      this.partnerPic = pic;
      this.partner.add([pic, text(this, 0, 212, p.name, 26, TXT.main, true)]);
      sfx('ring');
      if (this.status.text === t('duo.waiting')) this.status.setText('');
      setButtonEnabled(this.readyBtn, true, COLORS.lettuce);
    }
    // both ready: the partner takes their cooking pose, and the host gets the start button
    // (the game begins only when the host presses it; the guest waits here)
    if (s.bothReady && this.partnerPic && !this.partnerCooked) {
      this.partnerCooked = true;
      this.partnerPic.setTexture(chefTexture(this, p.chef, s.round === 3 ? 'as_cook' : 'cook'));
      fit(this.partnerPic, 240, 320);
    }
    if (!s.isHost && s.bothReady && this.status.text === t('duo.readyWait')) {
      this.status.setText(t('duo.hostStarting'));
    }
    if (s.canStart && !this.startBtn) {
      this.startBtn = button(this, W / 2, 660, t('duo.startGame'), () => {
        sfx('tap');
        s.startMatch();
      }, { w: 340, h: 84, size: 40, fill: COLORS.lettuce });
      this.status.setVisible(false);
    }
  }
}
