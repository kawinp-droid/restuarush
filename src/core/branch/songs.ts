import type { BranchId } from './data';

/** Branches whose own song is in public/audio (branch_<id>.mp3). Add one here when its file arrives. */
export const BRANCH_SONG_FILES: readonly BranchId[] = ['beach', 'kyoto', 'rooftop', 'amphawa', 'isekai'];

/** The song file (public/audio) for a branch: its own when there is one, else the usual bgm. */
export const branchSong = (b: BranchId, hasFile: boolean): string => (hasFile ? `branch_${b}.mp3` : 'bgm.mp3');

export const branchSongFile = (b: BranchId): string => branchSong(b, BRANCH_SONG_FILES.includes(b));
