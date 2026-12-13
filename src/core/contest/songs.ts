import type { ContestMode } from './progress';

/** Where the player is in the chef contest. */
export interface ContestScreen {
  screen: 'hub' | 'kitchen' | 'cutscene';
  cutscene?: string;
  won?: boolean;
  mode?: ContestMode;
}

/**
 * The song (public/audio) for a contest screen: lobby between rounds, battle in the kitchen, champion on a win.
 * All Star (v0.7.0) has its own battle song and its own cutscene song (opening and elimination); the hub and
 * the champion reuse the normal ones.
 */
export function contestSong(at: ContestScreen): string {
  if (at.screen === 'kitchen') return at.mode === 'allStar' ? 'allstar_battle.mp3' : 'contest_battle.mp3';
  if (at.won || at.cutscene === 'champion' || at.cutscene === 'as_champion') return 'contest_champion.mp3';
  if (at.cutscene === 'as_opening' || at.cutscene === 'as_elimination' || at.cutscene === 'duo_opening') return 'allstar_cutscene.mp3';
  return 'contest_lobby.mp3';
}

/** Playback pitch for the screen's song: the All Star elimination plays the cutscene song a little lower (darker). */
export function contestSongPitch(at: ContestScreen): number {
  return at.screen === 'cutscene' && at.cutscene === 'as_elimination' ? 0.92 : 1;
}
