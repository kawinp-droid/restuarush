import { describe, expect, it } from 'vitest';
import { contestSong, contestSongPitch } from '../../../src/core/contest/songs';

describe('contest songs', () => {
  it('lobby on the hub and the story scenes, battle in the kitchen, champion when winning', () => {
    expect(contestSong({ screen: 'hub' })).toBe('contest_lobby.mp3');
    expect(contestSong({ screen: 'hub', won: true })).toBe('contest_champion.mp3');
    expect(contestSong({ screen: 'kitchen' })).toBe('contest_battle.mp3');
    expect(contestSong({ screen: 'cutscene', cutscene: 'opening' })).toBe('contest_lobby.mp3');
    expect(contestSong({ screen: 'cutscene', cutscene: 'elimination' })).toBe('contest_lobby.mp3');
    expect(contestSong({ screen: 'cutscene', cutscene: 'champion' })).toBe('contest_champion.mp3');
  });
});

describe('All Star songs (v0.7.0)', () => {
  it('new opening and battle songs; the elimination reuses the opening song pitched down to 0.92x', () => {
    expect(contestSong({ screen: 'hub', mode: 'allStar' })).toBe('contest_lobby.mp3');
    expect(contestSong({ screen: 'hub', mode: 'allStar', won: true })).toBe('contest_champion.mp3');
    expect(contestSong({ screen: 'kitchen', mode: 'allStar' })).toBe('allstar_battle.mp3');
    expect(contestSong({ screen: 'cutscene', cutscene: 'as_opening' })).toBe('allstar_cutscene.mp3');
    expect(contestSong({ screen: 'cutscene', cutscene: 'as_elimination' })).toBe('allstar_cutscene.mp3');
    expect(contestSong({ screen: 'cutscene', cutscene: 'as_champion' })).toBe('contest_champion.mp3');
    expect(contestSongPitch({ screen: 'cutscene', cutscene: 'as_elimination' })).toBe(0.92);
    expect(contestSongPitch({ screen: 'cutscene', cutscene: 'as_opening' })).toBe(1);
    expect(contestSongPitch({ screen: 'kitchen', mode: 'allStar' })).toBe(1);
    // normal mode is unchanged
    expect(contestSong({ screen: 'kitchen', mode: 'normal' })).toBe('contest_battle.mp3');
  });
});
