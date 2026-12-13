import Phaser from 'phaser';
import { sfx } from '../audio';
import { t } from '../i18n';
import { getSave } from '../saveStore';
import { avatarFace, defaultAvatar } from '../view/avatar';
import { partnerChefCfg } from '../view/chef';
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
  private shownVersion = false;

  constructor() {
    super('DuoLobby');
  }

  init(c: DuoCarry): void {
    this.c = c;
    this.partnerKey = '';
    this.shownVersion = false;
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
    this.add.existing(avatarFace(this, save.avatar ?? 'chef', W / 2 - 260, 420, 70, 0xffffff, save.chef));
    text(this, W / 2 - 260, 520, save.shopName ?? t('duo.us'), 26, TXT.main, true);
    text(this, W / 2, 420, '+', 80, TXT.gold, true);
    this.partner = this.add.container(W / 2 + 260, 420);
    this.status = text(this, W / 2, 590, t('duo.waiting'), 28, TXT.gold, true);
    this.readyBtn = button(this, W / 2, 660, t('duo.ready'), () => {
      sfx('tap');
      session.ready();
      setButtonEnabled(this.readyBtn, false, COLORS.grey);
      this.status.setText(t('duo.readyWait'));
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
      this.scene.start('Cutscene', { id: 'duo_opening', chefPartner: partnerChefCfg(getSave().chef), next: { scene: 'Duo', data: this.c } });
      return;
    }
    if (s.phase === 'versionMismatch' && !this.shownVersion) {
      this.shownVersion = true;
      versionOverlay(this);
    }
    const p = s.partner;
    const key = `${p.name}|${p.avatar}`;
    if (p.name && key !== this.partnerKey) {
      this.partnerKey = key;
      this.partner.removeAll(true);
      this.partner.add([avatarFace(this, p.avatar ?? defaultAvatar(p.name), 0, 0, 70, 0xffffff), text(this, 0, 100, p.name, 26, TXT.main, true)]);
      sfx('ring');
      if (this.status.text === t('duo.waiting')) this.status.setText('');
      setButtonEnabled(this.readyBtn, true, COLORS.lettuce);
    }
  }
}
