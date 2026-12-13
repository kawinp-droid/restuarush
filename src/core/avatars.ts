import { BOSS_KINDS, bossKind, type BossKind } from './boss';
import { HELPER_SPOTS, helperUnlock, type HelperSpot } from './helpers';
import { friendLevel, REGULARS, type RegularId } from './regulars';
import { highestUnlockedLevel, type SaveData } from './save';

/** Profile pictures: the game's own characters, opened by playing. */
export type AvatarUnlock =
  | { kind: 'free' }
  | { kind: 'helper'; spot: HelperSpot }
  | { kind: 'regular'; id: RegularId }
  | { kind: 'critic' }
  | { kind: 'boss'; boss: BossKind }
  | { kind: 'contest' }
  | { kind: 'allStar' };

export interface AvatarDef { id: string; art: string; unlock: AvatarUnlock }

export const AVATARS: readonly AvatarDef[] = [
  // the player's own chef (drawn by view/chef.ts from their ChefConfig); first and default
  { id: 'chef', art: 'chef', unlock: { kind: 'free' } },
  ...[1, 2, 3, 4, 5].map((n): AvatarDef => ({ id: `customer_${n}`, art: `customer_${n}_happy`, unlock: { kind: 'free' } })),
  ...HELPER_SPOTS.map((spot): AvatarDef => ({ id: `helper_${spot}`, art: `helper_${spot}`, unlock: { kind: 'helper', spot } })),
  ...REGULARS.map((r): AvatarDef => ({ id: `regular_${r.id}`, art: `${r.art}_happy`, unlock: { kind: 'regular', id: r.id } })),
  { id: 'critic', art: 'critic_happy', unlock: { kind: 'critic' } },
  ...BOSS_KINDS.map((boss): AvatarDef => ({ id: `boss_${boss}`, art: `boss_${boss}_happy`, unlock: { kind: 'boss', boss } })),
  // the chef contest's champion picture (a contest art key, kept loaded once won)
  { id: 'contest_champion', art: 'avatar_contest_champion', unlock: { kind: 'contest' } },
  // the All Star champion's picture (falls back to the contest one until its art is in)
  { id: 'allstar_champion', art: 'avatar_allstar_champion', unlock: { kind: 'allStar' } },
];

const byId = new Map(AVATARS.map((a) => [a.id, a]));

/** The texture key for an avatar id (the first customer for an unknown one). */
export function avatarArt(id: string | null): string {
  return byId.get(id ?? '')?.art ?? 'customer_1_happy';
}

type AvatarSave = Pick<SaveData, 'stars' | 'friends' | 'tips' | 'contest'>;

export function avatarUnlocked(save: AvatarSave, id: string): boolean {
  const a = byId.get(id);
  if (!a) return false;
  const u = a.unlock;
  switch (u.kind) {
    case 'free': return true;
    case 'helper': return highestUnlockedLevel(save as SaveData) >= helperUnlock(u.spot);
    case 'regular': return friendLevel(save.friends[u.id] ?? 0) >= 3;
    case 'critic': return save.tips.includes('critic');
    case 'contest': return save.contest.wins > 0;
    case 'allStar': return save.contest.allStar.wins > 0;
    case 'boss': return Object.entries(save.stars).some(([lvl, st]) => (st ?? 0) > 0 && bossKind(Number(lvl)) === u.boss);
  }
}

export function parseAvatar(raw: unknown): string | null {
  return typeof raw === 'string' && byId.has(raw) ? raw : null;
}
