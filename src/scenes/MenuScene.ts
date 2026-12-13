import Phaser from 'phaser';
import { centerView, edges } from '../view/screen';
import { playMusic, setMusicMuted } from '../music';
import { setMuted, sfx } from '../audio';
import { askShopName } from '../install/nameDialog';
import { isInstalled, showInstallGuide } from '../install/installGuide';
import { syncShop } from '../net/ranking';
import { getSave, updateSave } from '../saveStore';
import { claimable, dayKey, refreshDaily } from '../core/missions';
import { highestUnlockedLevel } from '../core/save';
import { burgerStack } from '../view/items';
import { showCheckin } from '../view/checkinPopup';
import { showChefIntro } from '../view/chefPopup';
import { showContestIntro } from '../view/contestPopup';
import { showPastPrize } from '../view/prizePopup';
import { activeMode, contestUnlocked } from '../core/contest/progress';
import { branchesOpen } from '../core/branch/progress';
import { avatarFace } from '../view/avatar';
import { showSavePicker } from '../view/savePicker';
import { keepCloud, keepLocal, syncOnBoot } from '../net/account';

/** The cloud save is checked once each time the game is opened. */
let bootSynced = false;
import { button, COLORS, INK, nightBg, text, TXT } from '../view/ui';
import { getLang, setLang, t, type TextKey } from '../i18n';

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

    button(this, 780, 292, t('menu.challenge'), () => this.scene.start('LevelMap'), { w: 280, h: 88, size: 46 });
    // the branches, beside Challenge in its row and narrower: locked until the first branch's main level.
    // Too narrow for a side padlock, so the locked one stacks the padlock over the label.
    if (branchesOpen(save)) button(this, 995, 292, t('branch.menu'), () => this.scene.start('BranchList'), { w: 130, h: 88, size: 26, fill: 0x2aa6c9 });
    else {
      const b = button(this, 995, 292, t('branch.menuLocked'), () => this.lockedToast('branch.lockedNote', 995, 292), { w: 130, h: 88, size: 24, fill: COLORS.grey });
      b.add(padlock(this, 0, -22));
      (b.getData('label') as Phaser.GameObjects.Text).setY(20);
    }
    // the chef contest, right under Challenge: always there, locked until the shop has 500 stars
    const contestOpen = contestUnlocked(save);
    if (contestOpen) {
      const b = button(this, 746, 390, (activeMode(save.contest) === 'allStar' ? t('contest.as.menu' as TextKey, { n: save.contest.allStar.round }) : t('contest.menu', { n: save.contest.round })).replace(' · ', '\n'), () => this.scene.start('ContestHub', {}), { w: 200, h: 76, size: 20, fill: 0xd6336c });
      this.tweens.add({ targets: b, scale: 1.03, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    } else {
      const b = button(this, 746, 390, t('contest.menuLocked' as TextKey).replace(' · ', '\n'), () => this.lockedToast('contest.lockedNote', 746, 390), { w: 200, h: 76, size: 18, fill: COLORS.grey });
      b.add(padlock(this, -80, 0));
    }
    // the duo tournament, beside the chef contest: opens with the chef contest (500 stars)
    if (contestOpen) button(this, 954, 390, t('duo.menu'), () => this.scene.start('DuoHub'), { w: 200, h: 76, size: 26, fill: 0xf08c00 });
    else {
      const b = button(this, 954, 390, t('duo.menuLocked').replace(' · ', '\n'), () => this.lockedToast('duo.lockedNote', 954, 390), { w: 200, h: 76, size: 18, fill: COLORS.grey });
      b.add(padlock(this, -80, 0));
    }
    button(this, 850, 486, t('menu.openShop'), () => this.scene.start('Game', { mode: 'endless' }), { w: 420, h: 88, size: 46, fill: COLORS.lettuce });
    button(this, 745, 588, t('common.upgrades'), () => this.scene.start('Shop', { from: 'Menu' }), { w: 205, h: 80, size: 34, fill: COLORS.mustard });
    button(this, 955, 588, t('common.ranking'), () => this.scene.start('Ranking'), { w: 205, h: 80, size: 34, fill: COLORS.sky });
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
    // sound and music: two round icons in the top bar, left of the language switch
    const R = edges(this).right;
    soundIcon(this, R - 480, 55, 'sound', () => {
      const v = updateSave((d) => ({ ...d, muted: !d.muted }));
      setMuted(v.muted);
      return !v.muted;
    }, !save.muted);
    soundIcon(this, R - 565, 55, 'music', () => {
      const v = updateSave((d) => ({ ...d, musicMuted: !d.musicMuted }));
      setMusicMuted(v.musicMuted);
      return !v.musicMuted;
    }, !save.musicMuted);
    // once a day: the check-in reward (after the shop has a name)
    const showDaily = () => { if (save.shopName !== null) showCheckin(this, (coins) => coinLabel.setText(String(coins))); };
    // first launch since the modular chef: invite them to make their chef (guided tour in the editor)
    const withChefIntro = () => {
      if (save.shopName !== null && !getSave().chefSeen) showChefIntro(this, () => this.scene.start('Chef', { tutStep: 0 }), showDaily);
      else showDaily();
    };
    // a champion from before the prize money gets it first (v0.7.5), then the check-in
    const checkin = () => { if (!showPastPrize(this, (coins) => { coinLabel.setText(String(coins)); withChefIntro(); })) withChefIntro(); };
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

  private lockedToast(key: 'contest.lockedNote' | 'branch.lockedNote' | 'duo.lockedNote', x = 850, y = 390): void {
    sfx('reject');
    const m = text(this, x, y, t(key as TextKey), 26, '#ffffff', true).setDepth(200);
    m.setBackgroundColor('#2a1430').setPadding(16, 8, 16, 8);
    this.tweens.add({ targets: m, alpha: 0, delay: 1600, duration: 400, onComplete: () => m.destroy() });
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
/** A small grey lock, drawn (no picture needed). */
export function padlock(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics({ x, y });
  g.lineStyle(6, 0xffffff, 1).beginPath().arc(0, -8, 11, Math.PI, 0).strokePath();
  g.lineBetween(-11, -8, -11, 0).lineBetween(11, -8, 11, 0);
  g.fillStyle(0xffffff, 1).fillRoundedRect(-17, -2, 34, 26, 6);
  g.fillStyle(COLORS.grey, 1).fillCircle(0, 9, 4);
  return g;
}

/** A round on/off icon: a speaker for sound, a note for music; struck through when off. */
function soundIcon(scene: Phaser.Scene, x: number, y: number, kind: 'sound' | 'music', toggle: () => boolean, on: boolean): void {
  const g = scene.add.graphics({ x, y }).setDepth(100);
  const draw = (isOn: boolean) => {
    g.clear();
    g.fillStyle(COLORS.ink, 1).fillCircle(0, 0, 35);
    g.fillStyle(isOn ? COLORS.panel : COLORS.grey, 1).fillCircle(0, 0, 31);
    g.fillStyle(0xffffff, isOn ? 1 : 0.55);
    if (kind === 'sound') {
      g.fillRect(-15, -7, 9, 14);
      g.fillTriangle(-8, 0, 4, -15, 4, 15);
      if (isOn) {
        g.lineStyle(3, 0xffffff, 1);
        g.beginPath().arc(6, 0, 9, -0.8, 0.8).strokePath();
        g.beginPath().arc(6, 0, 15, -0.8, 0.8).strokePath();
      }
    } else {
      g.fillEllipse(-7, 11, 14, 11).fillEllipse(11, 7, 14, 11);
      g.fillRect(-2, -15, 4, 26).fillRect(16, -19, 4, 26);
      g.fillTriangle(-2, -15, 20, -19, 20, -11).fillTriangle(-2, -15, -2, -7, 20, -11);
    }
    if (!isOn) g.lineStyle(6, COLORS.tomato, 1).lineBetween(-20, -20, 20, 20);
  };
  draw(on);
  scene.add.zone(x, y, 76, 76).setInteractive({ useHandCursor: true }).on('pointerup', () => {
    draw(toggle());
    sfx('tap');
  });
}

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
  avatarFace(scene, avatar ?? 'chef', L + 60, 55, 34, COLORS.mustard, getSave().chef).setDepth(101);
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
