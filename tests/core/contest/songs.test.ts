import { describe, expect, it } from 'vitest';
import { contestSong } from '../../../src/core/contest/songs';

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
