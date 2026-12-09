/** Where the player is in the chef contest. */
export interface ContestScreen {
  screen: 'hub' | 'kitchen' | 'cutscene';
  cutscene?: string;
  won?: boolean;
}

/** The song (public/audio) for a contest screen: lobby between rounds, battle in the kitchen, champion on a win. */
export function contestSong(at: ContestScreen): string {
  if (at.screen === 'kitchen') return 'contest_battle.mp3';
  if (at.won || at.cutscene === 'champion' || at.cutscene === 'as_champion') return 'contest_champion.mp3';
  return 'contest_lobby.mp3';
}
