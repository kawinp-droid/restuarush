import Phaser from 'phaser';
import { centerView, edges } from '../view/screen';
import { playMusic, setMusicMuted } from '../music';
import { setMuted } from '../audio';
import { askShopName } from '../install/nameDialog';
import { isInstalled, showInstallGuide } from '../install/installGuide';
import { syncShop } from '../net/ranking';
import { getSave, updateSave } from '../saveStore';
import { claimable, dayKey, refreshDaily } from '../core/missions';
import { highestUnlockedLevel } from '../core/save';
import { burgerStack } from '../view/items';
import { showCheckin } from '../view/checkinPopup';
import { showContestIntro } from '../view/contestPopup';
import { contestUnlocked } from '../core/contest/progress';
import { avatarFace } from '../view/avatar';
import { showSavePicker } from '../view/savePicker';
import { keepCloud, keepLocal, syncOnBoot } from '../net/account';

/** The cloud save is checked once each time the game is opened. */
let bootSynced = false;
import { button, COLORS, INK, nightBg, text, TXT } from '../view/ui';
import { getLang, setLang, t } from '../i18n';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    centerView(this);
    const save = getSave();
    setMuted(save.muted);
    setMusicMuted(save.musicMuted);
    playMusic('menu');
    nightBg(this, 360);

    const coinLabel = coinBadge(this, save.coins);
    // the version, small under the coins, to tell from a phone which build is running
    text(this, edges(this).right - 40, 116, `v${__VERSION__}`, 20, TXT.soft).setOrigin(1, 0.5).setAlpha(0.7);
    langSwitch(this, () => this.scene.restart());
    const nameLabel = shopNameBadge(this, save.shopName, save.avatar, () => (getSave().shopName === null ? this.rename(nameLabel) : this.scene.start('Profile')));
    if (save.shopName === null) this.rename(nameLabel);

    // in a browser tab, a way back to the install steps (the app from the home screen needs none)
    if (!isInstalled()) button(this, 150, 134, t('menu.install'), showInstallGuide, { w: 210, h: 62, size: 26, fill: COLORS.indigo });

    const burger = burgerStack(this, 230, { bun: true, patty: true, toppings: ['lettuce', 'tomato', 'onion'] });
    burger.setPosition(330, 520);
    this.tweens.add({ targets: burger, y: 500, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const title = text(this, 850, 165, 'Restuarush', 92, TXT.pink, true).setStroke(INK, 14);
    title.setShadow(0, 8, '#000000', 0, true, true);
    this.tweens.add({ targets: title, scale: 1.04, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // the chef contest, once level 250 is cleared: a lasting button that says which round is next
    const contestOpen = contestUnlocked(save);
    if (contestOpen) {
      burger.setScale(0.74);
      const b = button(this, 330, 232, t('contest.menu', { n: save.contest.round }), () => this.scene.start('ContestHub', {}), { w: 400, h: 76, size: 26, fill: 0xd6336c });
      this.tweens.add({ targets: b, scale: 1.04, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    button(this, 850, 306, t('menu.challenge'), () => this.scene.start('LevelMap'), { w: 420, h: 96, size: 46 });
    button(this, 850, 420, t('menu.openShop'), () => this.scene.start('Game', { mode: 'endless' }), { w: 420, h: 96, size: 46, fill: COLORS.lettuce });
    button(this, 745, 532, t('common.upgrades'), () => this.scene.start('Shop', { from: 'Menu' }), { w: 205, h: 84, size: 34, fill: COLORS.mustard });
    button(this, 955, 532, t('common.ranking'), () => this.scene.start('Ranking'), { w: 205, h: 84, size: 34, fill: COLORS.sky });
    // daily missions, with a red count of rewards waiting to be claimed
    const daily = updateSave((d) => ({ ...d, daily: refreshDaily(d.daily, dayKey(new Date()), highestUnlockedLevel(d)) })).daily;
    const missions = button(this, 78, 652, t('menu.missions'), () => this.scene.start('Missions'), { w: 148, h: 80, size: 23, fill: COLORS.indigo });
    button(this, 234, 652, t('menu.decor'), () => this.scene.start('Decor'), { w: 148, h: 80, size: 23, fill: COLORS.tomato });
    button(this, 390, 652, t('menu.friends'), () => this.scene.start('Friends'), { w: 148, h: 80, size: 23, fill: 0x9b6bff });
    button(this, 546, 652, t('menu.helpers'), () => this.scene.start('Helpers'), { w: 148, h: 80, size: 23, fill: COLORS.lettuce });
    const ready = claimable(daily);
    if (ready > 0) {
      const bx = missions.x + 64, by = missions.y - 36;
      this.add.graphics().fillStyle(COLORS.ink, 1).fillCircle(bx, by, 25).fillStyle(COLORS.tomato, 1).fillCircle(bx, by, 21);
      text(this, bx, by, String(ready), 28, TXT.main, true);
      this.tweens.add({ targets: missions, scale: 1.04, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    const sound = button(this, 745, 636, t(save.muted ? 'menu.soundOff' : 'menu.soundOn'), () => {
      const s = updateSave((d) => ({ ...d, muted: !d.muted }));
      setMuted(s.muted);
      (sound.getData('label') as Phaser.GameObjects.Text).setText(t(s.muted ? 'menu.soundOff' : 'menu.soundOn'));
    }, { w: 205, h: 68, size: 28, fill: 0xffffff });
    const music = button(this, 955, 636, t(save.musicMuted ? 'menu.musicOff' : 'menu.musicOn'), () => {
      const s = updateSave((d) => ({ ...d, musicMuted: !d.musicMuted }));
      setMusicMuted(s.musicMuted);
      (music.getData('label') as Phaser.GameObjects.Text).setText(t(s.musicMuted ? 'menu.musicOff' : 'menu.musicOn'));
    }, { w: 205, h: 68, size: 28, fill: 0xffffff });
    // once a day: the check-in reward (after the shop has a name)
    const checkin = () => { if (save.shopName !== null) showCheckin(this, (coins) => coinLabel.setText(String(coins))); };
    // the contest invitation comes once, before the check-in
    if (contestOpen && !save.contest.seen) showContestIntro(this, () => this.scene.start('ContestHub', {}), checkin);
    else checkin();
    if (!bootSynced) {
      bootSynced = true;
      void syncOnBoot().then((r) => {
        if (r === 'pulled') {
          void syncShop();
          if (this.scene.isActive()) this.scene.restart();
        } else if (typeof r === 'object' && this.scene.isActive()) {
          showSavePicker(this, getSave(), r.ask, (which) => {
            if (which === 'cloud') {
              keepCloud(r.ask);
              void syncShop();
              this.scene.restart();
            } else {
              // this device's shop goes back on the board under the account (its old row was removed)
              updateSave((d) => ({ ...d, syncPending: true }));
              void keepLocal(r.ask).then(() => syncShop());
            }
          });
        }
      });
    }
  }

  private rename(label: Phaser.GameObjects.Text): void {
    void askShopName(getSave().shopName).then((name) => {
      const s = updateSave((d) => (d.shopName === name ? d : { ...d, shopName: name, syncPending: true }));
      if (label.active) label.setText(s.shopName ?? '');
      void syncShop();
    });
  }
}

/** TH | EN pill left of the coin badge; tapping switches language and redraws the menu. */
function langSwitch(scene: Phaser.Scene, redraw: () => void): void {
  const R = edges(scene).right;
  const cx = R - 345;
  const w = 150;
  const h = 62;
  const g = scene.add.graphics().setDepth(100);
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(cx - w / 2 - 4, 55 - h / 2 - 4, w + 8, h + 8, (h + 8) / 2);
  g.fillStyle(COLORS.panel, 1).fillRoundedRect(cx - w / 2, 55 - h / 2, w, h, h / 2);
  const cur = getLang();
  (['th', 'en'] as const).forEach((l, i) => {
    const x = cx - w / 4 + (i * w) / 2;
    if (l === cur) g.fillStyle(COLORS.tomato, 1).fillRoundedRect(x - w / 4 + 4, 55 - h / 2 + 4, w / 2 - 8, h - 8, (h - 8) / 2);
    text(scene, x, 55, l.toUpperCase(), 28, l === cur ? TXT.main : TXT.soft, true).setDepth(101);
  });
  scene.add.zone(cx, 55, w + 8, h + 8).setInteractive({ useHandCursor: true }).on('pointerup', () => {
    const next = getLang() === 'th' ? 'en' : 'th';
    updateSave((d) => ({ ...d, lang: next }));
    setLang(next);
    redraw();
  });
}

/** Top-left: profile picture and shop name; tap for the profile page. */
function shopNameBadge(scene: Phaser.Scene, name: string | null, avatar: string | null, onTap: () => void): Phaser.GameObjects.Text {
  const L = edges(scene).left;
  const label = text(scene, L + 104, 55, name ?? '', 30, TXT.soft, true).setOrigin(0, 0.5).setDepth(101);
  avatarFace(scene, avatar ?? 'customer_1', L + 60, 55, 34, COLORS.mustard).setDepth(101);
  const hit = scene.add.zone(L + 26, 16, 520, 78).setOrigin(0, 0).setInteractive({ useHandCursor: true });
  hit.on('pointerup', onTap);
  return label;
}

export function coinBadge(scene: Phaser.Scene, coins: number): Phaser.GameObjects.Text {
  const R = edges(scene).right;
  const g = scene.add.graphics().setDepth(100);
  g.fillStyle(COLORS.ink, 1).fillRoundedRect(R - 254, 16, 228, 78, 39);
  g.fillStyle(COLORS.panel, 1).fillRoundedRect(R - 250, 20, 220, 70, 35);
  g.lineStyle(2, COLORS.lavender, 0.6).strokeRoundedRect(R - 244, 26, 208, 58, 29);
  scene.add.image(R - 210, 55, 'coin').setDisplaySize(52, 52).setDepth(101);
  return text(scene, R - 120, 55, String(coins), 36, TXT.gold, true).setDepth(101);
}
