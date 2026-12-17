import Phaser from 'phaser';
import { centerView } from '../view/screen';
import { artUrl } from '../view/artUrl';
import { setMusicMuted } from '../music';
import { getSave, updateSave } from '../saveStore';
import { applyTestLink, resumeAfterClose } from '../core/contest/progress';
import { ASSET_KEYS } from '../assets';
import { RASTER, rasterKeys } from '../view/art';
import { isThemeKey, queueTheme } from '../view/themes';
import { CONTEST_ART_KEYS, keepOnDrop } from '../view/contestArtKeys';
import { ALL_BRANCH_KEYS } from '../view/branchArtKeys';
import { isBranchId } from '../core/branch/data';
import { applyBranchLink } from '../core/branch/progress';
import { newDuoSession } from './duoSession';
import { openFakeDuoLink } from '../net/fakeDuoLink';
import type { DuoRound } from '../core/duo/menu';
import { sfx, unlockAudio } from '../audio';
import { syncShop } from '../net/ranking';
import { COLORS, FONT, INK, nightBg, text, TXT } from '../view/ui';
import { MC_BOOT_KEYS } from '../core/chef';
import { queueChefArt } from '../view/chef';
import { t } from '../i18n';

/** Startup progress for the self-diagnosis box in index.html. */
function stage(name: string): void {
  const w = window as unknown as { __restuarushStage?: string; __restuarushReady?: boolean };
  w.__restuarushStage = name;
  alive();
  if (name === 'ready') w.__restuarushReady = true;
}

/** Something arrived: index.html only worries once this has stood still for a while. */
function alive(): void {
  (window as unknown as { __restuarushAlive?: number }).__restuarushAlive = Date.now();
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  /** Pictures that did not download (a dropped connection); retried before the game starts. */
  private failed: { key: string; url: string; svg: boolean }[] = [];

  preload(): void {
    stage('loading');
    this.failed = [];
    this.load.on('loaderror', (f: Phaser.Loader.File) => {
      this.failed.push({ key: f.key, url: String(f.url), svg: f.type === 'svg' });
    });
    centerView(this);
    document.getElementById('loading')?.remove();
    const bar = this.add.graphics();
    const label = text(this, 640, 360, t('boot.loading', { n: 0 }), 30, '#ffffff', true);
    this.load.on('fileprogress', alive);
    this.load.on('progress', (p: number) => {
      alive();
      label.setText(t('boot.loading', { n: Math.floor(p * 100) }));
      bar.clear();
      bar.fillStyle(COLORS.ink, 1).fillRoundedRect(440, 400, 400, 32, 16);
      bar.fillStyle(COLORS.tomato, 1).fillRoundedRect(446, 406, 388 * p, 20, 10);
    });
    // AI raster art where it exists, the original SVG otherwise
    for (const key of ASSET_KEYS) {
      if (RASTER[key]) this.load.image(key, artUrl(key));
      else this.load.svg(key, artUrl(key, 'svg'));
    }
    // theme pictures: only the one in use (the others load in the Decor page)
    // contest pictures load with the contest screens; only its rewards (shop, profile, ranking) load here
    // branch pictures load with the branch screens
    const contest = new Set<string>(CONTEST_ART_KEYS);
    const branch = new Set<string>(ALL_BRANCH_KEYS);
    for (const key of rasterKeys(ASSET_KEYS)) if (!isThemeKey(key) && !branch.has(key) && (!contest.has(key) || keepOnDrop(key))) this.load.image(key, artUrl(key));
    // the modular chef's standing/trophy bodies, for the menu badge and profile portraits
    queueChefArt(this, MC_BOOT_KEYS);
    queueTheme(this, getSave().themes.current);
  }

  async create(): Promise<void> {
    setMusicMuted(getSave().musicMuted);
    try {
      await Promise.all([document.fonts.load(`36px ${FONT}`), document.fonts.load(`bold 36px ${FONT}`)]);
    } catch {
      // fall back to system font
    }
    // a picture that failed to download would show as a green "missing" box all game long
    for (let attempt = 0; attempt < 3 && this.failed.length > 0; attempt++) {
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      await this.retryFailed();
    }
    if (this.failed.length > 0) {
      this.offline();
      return;
    }
    stage('ready');
    this.children.removeAll(true);
    nightBg(this, 360);
    text(this, 640, 290, 'Restuarush', 96, TXT.pink, true).setStroke(INK, 14);
    const tap = text(this, 640, 520, t('boot.tap'), 48, '#ffffff', true);
    text(this, 640, 690, `v${__VERSION__}`, 20, TXT.soft).setAlpha(0.6);
    this.tweens.add({ targets: tap, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });
    this.input.once('pointerup', () => {
      unlockAudio();
      sfx('tap');
      // a contest round the app was closed in the middle of: replays, or is a knock-out (same round, time added) if a hat was lost
      if (getSave().contest.playing) updateSave((s) => ({ ...s, contest: resumeAfterClose(s.contest) }));
      if (getSave().contest.allStar.playing) updateSave((s) => ({ ...s, contest: { ...s.contest, allStar: resumeAfterClose(s.contest.allStar) } }));
      // ?contest=1(&allstar=1)(&round=N): open the contest (or All Star) on this device for testing (never a win or a time)
      const link = new URLSearchParams(location.search);
      if (link.get('contest') === '1') updateSave((s) => ({ ...s, contest: applyTestLink(s.contest, link) }));
      // ?branch=<id>(&level=N): open that branch on this device for testing (never stars or coins)
      const branch = link.get('branch');
      if (import.meta.env.DEV && isBranchId(branch)) {
        updateSave((s) => applyBranchLink(s, link, import.meta.env.DEV));
        void syncShop();
        this.scene.start('BranchHub', { branch });
        return;
      }
      // DEV only: ?duo=bot&round=N plays round N with the bot (never saved); ?duo=fake&seat=p1|p2 pairs two tabs here
      const duo = import.meta.env.DEV ? link.get('duo') : null;
      if (duo === 'bot') {
        const round = Math.min(3, Math.max(1, Number(link.get('round')) || 1)) as DuoRound;
        const session = newDuoSession(null, 'p1', round);
        session.ready();
        this.scene.start('Duo', { session, link: null, test: true });
        return;
      }
      if (duo === 'fake') {
        const fake = openFakeDuoLink();
        this.scene.start('DuoLobby', { session: newDuoSession(fake, link.get('seat') === 'p2' ? 'p2' : 'p1'), link: fake, code: 'TEST', test: true });
        return;
      }
      void syncShop(); // anything that failed to upload last time
      const dev = import.meta.env.DEV ? new URLSearchParams(location.search).get('level') : null;
      if (dev) this.scene.start('Game', dev === 'endless' ? { mode: 'endless' } : { mode: 'challenge', level: Number(dev) });
      else this.scene.start('Menu');
    });
  }

  private retryFailed(): Promise<void> {
    const again = this.failed;
    this.failed = [];
    for (const f of again) {
      if (f.svg) this.load.svg(f.key, f.url);
      else this.load.image(f.key, f.url);
    }
    return new Promise((resolve) => {
      this.load.once('complete', () => resolve());
      this.load.start();
    });
  }

  /** Some pictures could not be downloaded: say so, and start over on a tap. */
  private offline(): void {
    stage('ready');
    this.children.removeAll(true);
    nightBg(this, 360);
    text(this, 640, 260, t('boot.offline'), 44, '#ffffff', true);
    text(this, 640, 330, t('boot.offlineSub', { n: this.failed.length }), 26, TXT.soft, true);
    const retry = text(this, 640, 480, t('boot.retry'), 48, TXT.gold, true);
    this.tweens.add({ targets: retry, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    this.input.once('pointerup', () => location.reload());
  }
}
