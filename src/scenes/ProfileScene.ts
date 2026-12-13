import Phaser from 'phaser';
import { centerView, edges, FULL } from '../view/screen';
import { playMusic } from '../music';
import { askShopName } from '../install/nameDialog';
import { AVATARS, avatarUnlocked, type AvatarDef } from '../core/avatars';
import { helperUnlock } from '../core/helpers';
import { syncShop } from '../net/ranking';
import { accountEmail, inAppBrowser, loginEnabled, loginGoogle, logout } from '../net/account';
import { getSave, updateSave } from '../saveStore';
import { avatarFace } from '../view/avatar';
import { queueChefArt } from '../view/chef';
import { button, COLORS, text, TXT } from '../view/ui';
import { t, type TextKey } from '../i18n';

const COLS = 6;
const CELL = 116;
const GRID_X = 590;
const GRID_Y = 190;

/** Shop name, profile picture and (once set up) the Google account. */
export class ProfileScene extends Phaser.Scene {
  private hint: Phaser.GameObjects.Text | null = null;

  constructor() {
    super('Profile');
  }

  preload(): void {
    queueChefArt(this);
  }

  create(): void {
    playMusic('menu');
    centerView(this);
    const save = getSave();
    const L = edges(this).left;
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x3d2c74, 0x3d2c74, COLORS.nightDeep, COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, FULL.h);
    bg.fillStyle(COLORS.nightDeep, 1).fillRect(FULL.x, FULL.y, FULL.w, 100 - FULL.y);
    bg.fillStyle(COLORS.sky, 1).fillRect(FULL.x, 98, FULL.w, 3);
    text(this, L + 180, 52, t('profile.title'), 44, '#ffffff', true).setOrigin(0, 0.5);
    button(this, L + 90, 50, t('common.back'), () => this.scene.start('Menu'), { w: 130, h: 70, size: 30, fill: 0xffffff });

    // left: the picture and the name
    const px = 270;
    bg.fillStyle(COLORS.ink, 1).fillRoundedRect(px - 194, 126, 388, 560, 26);
    bg.fillStyle(COLORS.panel, 1).fillRoundedRect(px - 190, 130, 380, 552, 22);
    avatarFace(this, save.avatar ?? 'chef', px, 262, 104, COLORS.mustard, save.chef);
    text(this, px, 400, save.shopName ?? '', 34, TXT.main, true).setWordWrapWidth(340);
    button(this, px - 95, 466, t('rank.rename'), () => this.rename(), { w: 180, h: 70, size: 26, fill: COLORS.mustard });
    button(this, px + 95, 466, t('chef.edit' as TextKey), () => this.scene.start('Chef'), { w: 180, h: 70, size: 26, fill: COLORS.lettuce });
    this.accountBox(px, 590);

    // right: every picture, locked ones dimmed
    text(this, GRID_X + (COLS * CELL) / 2 - CELL / 2, 146, t('profile.pick'), 30, TXT.soft, true);
    AVATARS.forEach((a, i) => this.cell(a, GRID_X + (i % COLS) * CELL, GRID_Y + 56 + Math.floor(i / COLS) * CELL, save.avatar === a.id));
    this.hint = text(this, GRID_X + (COLS * CELL) / 2 - CELL / 2, 660, '', 26, TXT.gold, true);
  }

  private cell(a: AvatarDef, x: number, y: number, picked: boolean): void {
    const save = getSave();
    const open = avatarUnlocked(save, a.id);
    const face = avatarFace(this, a.id, x, y, 48, picked ? COLORS.mustard : COLORS.ink, save.chef);
    if (picked) {
      face.setScale(1.08);
      text(this, x + 38, y + 36, '✓', 30, TXT.good, true).setStroke('#2a1430', 6);
    }
    if (!open) {
      face.setAlpha(0.35);
      text(this, x, y, '🔒', 34, TXT.main);
    }
    this.add.zone(x, y, CELL - 6, CELL - 6).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (!open) {
        this.hint?.setText(this.lockText(a));
        return;
      }
      updateSave((d) => ({ ...d, avatar: a.id, syncPending: d.shopName !== null ? true : d.syncPending }));
      void syncShop();
      this.scene.restart();
    });
  }

  private lockText(a: AvatarDef): string {
    const u = a.unlock;
    switch (u.kind) {
      case 'free': return '';
      case 'helper': return t('profile.lock.level', { n: helperUnlock(u.spot) });
      case 'regular': return t('profile.lock.regular', { name: t(`regular.${u.id}` as TextKey) });
      case 'critic': return t('profile.lock.critic');
      case 'boss': return t('profile.lock.boss', { name: t(`boss.${u.boss}` as TextKey) });
      case 'contest': return t('contest.lockAvatar' as TextKey);
      case 'allStar': return t('contest.as.lockAvatar' as TextKey);
    }
  }

  /** Google login: a button, the account it is saved to, or a note in in-app browsers. */
  private accountBox(x: number, y: number): void {
    if (!loginEnabled()) return;
    if (inAppBrowser()) {
      text(this, x, y, t('account.inApp'), 22, TXT.soft, true).setAlign('center');
      return;
    }
    void accountEmail().then((email) => {
      if (!this.scene.isActive()) return;
      if (email !== null) {
        text(this, x, y - 26, t('account.as', { email }), 20, TXT.good, true).setAlign('center');
        button(this, x, y + 46, t('account.logout'), () => {
          if (!window.confirm(t('account.logoutAsk'))) return;
          void logout().then(() => this.scene.start('Menu'));
        }, { w: 240, h: 60, size: 24, fill: 0xffffff });
        return;
      }
      const note = text(this, x, y + 58, t('account.why'), 18, TXT.soft, true).setWordWrapWidth(340).setAlign('center');
      button(this, x, y - 4, t('account.login'), () => {
        note.setText(t('account.wait'));
        void loginGoogle().catch((e: unknown) => note.setText(String((e as Error)?.message ?? e).slice(0, 80)));
      }, { w: 320, h: 72, size: 28, fill: COLORS.lettuce });
    });
  }

  private rename(): void {
    void askShopName(getSave().shopName).then((name) => {
      updateSave((d) => (d.shopName === name ? d : { ...d, shopName: name, syncPending: true }));
      void syncShop();
      if (this.scene.isActive()) this.scene.restart();
    });
  }
}
