import '@fontsource/kanit/400.css';
import '@fontsource/kanit/700.css';
import Phaser from 'phaser';
import { suspendAudio, unlockAudio } from './audio';
import { goFullscreen } from './install/fullscreen';
import { autoInstallGuide, catchInstallPrompt } from './install/installGuide';
import { fitGameBox, showViewportDebug } from './install/viewport';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { LevelMapScene } from './scenes/LevelMapScene';
import { ResultScene } from './scenes/ResultScene';
import { DecorScene } from './scenes/DecorScene';
import { FriendsScene } from './scenes/FriendsScene';
import { HelpersScene } from './scenes/HelpersScene';
import { ProfileScene } from './scenes/ProfileScene';
import { MissionsScene } from './scenes/MissionsScene';
import { RankingScene } from './scenes/RankingScene';
import { ShopScene } from './scenes/ShopScene';
import { ContestScene } from './scenes/ContestScene';
import { ContestHubScene } from './scenes/ContestHubScene';
import { CutsceneScene } from './scenes/CutsceneScene';
import { BranchListScene } from './scenes/BranchListScene';
import { BranchHubScene } from './scenes/BranchHubScene';
import { BranchMapScene } from './scenes/BranchMapScene';
import { BranchScene } from './scenes/BranchScene';
import { BranchShopScene } from './scenes/BranchShopScene';
import { DuoHubScene } from './scenes/DuoHubScene';
import { DuoLobbyScene } from './scenes/DuoLobbyScene';
import { DuoScene } from './scenes/DuoScene';
import { DuoResultScene } from './scenes/DuoResultScene';
import { ChefScene } from './scenes/ChefScene';
import { setLang, t } from './i18n';
import { getSave } from './saveStore';
import { startVersionGate } from './net/versionGate';
import { guardLoads } from './view/loadGuard';

setLang(getSave().lang);
// an out-of-date copy gets a wall saying to close and reopen the app
startVersionGate();

const box = document.getElementById('game')!;
fitGameBox(box);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#1a1430',
  scale: { mode: Phaser.Scale.EXPAND, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 2 },
  // sound goes through zzfx and music.ts; Phaser's own audio is unused, and its context.resume()
  // calls are never caught (an in-app browser that refuses audio showed it as an error)
  audio: { noAudio: true },
  scene: [BootScene, MenuScene, LevelMapScene, GameScene, ResultScene, ShopScene, RankingScene, MissionsScene, DecorScene, FriendsScene, HelpersScene, ProfileScene, ChefScene, ContestScene, ContestHubScene, CutsceneScene, BranchListScene, BranchHubScene, BranchMapScene, BranchScene, BranchShopScene, DuoHubScene, DuoLobbyScene, DuoScene, DuoResultScene],
});
guardLoads(game);

// iOS (home-screen app especially) settles the safe-area insets and the viewport after rotating or
// launching without a window resize Phaser trusts, leaving the canvas taller than the screen and its
// top and bottom cut off. Re-measure whenever the game box changes size, and once more after it settles.
const remeasure = (): void => {
  fitGameBox(box);
  game.scale.refresh();
  setTimeout(() => { fitGameBox(box); game.scale.refresh(); }, 250);
};
new ResizeObserver(() => game.scale.refresh()).observe(box);
window.addEventListener('resize', remeasure);
window.addEventListener('orientationchange', remeasure);
window.visualViewport?.addEventListener('resize', remeasure);
window.visualViewport?.addEventListener('scroll', remeasure);
// the page itself changing size (an installed app finishing its launch) re-fits the game too
new ResizeObserver(remeasure).observe(document.documentElement);
window.addEventListener('pageshow', remeasure);
for (const ms of [300, 1000, 2500]) setTimeout(remeasure, ms);
if (new URLSearchParams(location.search).has('debug')) showViewportDebug(box);

// dev server, or a test build made with --mode development (screenshot scripts)
if (import.meta.env.DEV || import.meta.env.MODE === 'development') (window as unknown as { __game: Phaser.Game }).__game = game;

// Freeze the round when the phone locks or the player switches apps.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  suspendAudio();
  const g = game.scene.getScene('Game') as GameScene | null;
  if (g && g.scene.isActive()) g.pause(t('game.break'));
  // the contest only pauses here: walking out through its pause menu is what eliminates
  const c = game.scene.getScene('Contest') as ContestScene | null;
  if (c && c.scene.isActive()) c.pause(t('game.break'));
  const br = game.scene.getScene('Branch') as BranchScene | null;
  if (br && br.scene.isActive()) br.pause(t('game.break'));
});

// Holding the phone upright covers the game with a "rotate" prompt (index.html): freeze the round meanwhile.
const portrait = matchMedia('(orientation: portrait) and (pointer: coarse)');
portrait.addEventListener('change', () => {
  if (!portrait.matches) return;
  const g = game.scene.getScene('Game') as GameScene | null;
  if (g && g.scene.isActive()) g.pause(t('game.break'));
  // the contest only pauses here: walking out through its pause menu is what eliminates
  const c = game.scene.getScene('Contest') as ContestScene | null;
  if (c && c.scene.isActive()) c.pause(t('game.break'));
  const br = game.scene.getScene('Branch') as BranchScene | null;
  if (br && br.scene.isActive()) br.pause(t('game.break'));
});

// iOS needs a fresh user gesture to restart audio after the app was backgrounded.
document.addEventListener('pointerup', () => {
  unlockAudio();
  goFullscreen();
});

// how to install the game, shown by itself on a phone browser; a moment late so Chrome's own install offer can arrive first
catchInstallPrompt();
setTimeout(() => autoInstallGuide(import.meta.env.DEV && new URLSearchParams(location.search).has('ioshint')), 1500);
