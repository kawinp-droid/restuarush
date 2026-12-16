import { describe, expect, it } from 'vitest';
import { BRANCH_IDS } from '../../../src/core/branch/data';
import { BRANCH_SONG_FILES, branchSong, branchSongFile } from '../../../src/core/branch/songs';

describe('branch songs', () => {
  it('plays the branch mp3 when it is in the build, the usual bgm otherwise', () => {
    expect(branchSong('beach', true)).toBe('branch_beach.mp3');
    expect(branchSong('amphawa', true)).toBe('branch_amphawa.mp3');
    expect(branchSongFile('isekai')).toBe('branch_isekai.mp3');
    expect(branchSong('kyoto', false)).toBe('bgm.mp3');
  });

  it('only lists songs that exist', () => {
    for (const b of BRANCH_IDS) expect(branchSongFile(b)).toBe(BRANCH_SONG_FILES.includes(b) ? `branch_${b}.mp3` : 'bgm.mp3');
  });
});
