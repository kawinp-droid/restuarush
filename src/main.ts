import '@fontsource/kanit/400.css';
import '@fontsource/kanit/700.css';
import Phaser from 'phaser';
import { suspendAudio, unlockAudio } from './audio';
import { showIosInstallHint } from './install/iosHint';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { LevelMapScene } from './scenes/LevelMapScene';
import { ResultScene } from './scenes/ResultScene';
import { ShopScene } from './scenes/ShopScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#1a1430',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 2 },
  scene: [BootScene, MenuScene, LevelMapScene, GameScene, ResultScene, ShopScene],
});

if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;

// Freeze the round when the phone locks or the player switches apps.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  suspendAudio();
  const g = game.scene.getScene('Game') as GameScene | null;
  if (g && g.scene.isActive()) g.pause('พักก่อน');
});

// Holding the phone upright covers the game with a "rotate" prompt (index.html): freeze the round meanwhile.
const portrait = matchMedia('(orientation: portrait) and (pointer: coarse)');
portrait.addEventListener('change', () => {
  if (!portrait.matches) return;
  const g = game.scene.getScene('Game') as GameScene | null;
  if (g && g.scene.isActive()) g.pause('พักก่อน');
});

// iOS needs a fresh user gesture to restart audio after the app was backgrounded.
document.addEventListener('pointerup', () => unlockAudio());

showIosInstallHint(import.meta.env.DEV && new URLSearchParams(location.search).has('ioshint'));
