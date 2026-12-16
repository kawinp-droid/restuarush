import { BRANCHES, BRANCH_IDS, binArt, ICE, ICE_ART, itemArt, machineArt, type BranchId } from '../core/branch/data';

/** Pictures on each branch's `*_stations` sheet, in reading order (beach's first is its counter); 0 = no such sheet. */
export const STATION_PICS: Record<BranchId, number> = { beach: 5, kyoto: 4, rooftop: 4, amphawa: 6, isekai: 0 };
export const MOODS = ['happy', 'wait1', 'wait2', 'angry'] as const;
export type Mood = (typeof MOODS)[number];
/** Amphawa's customer boats: tour boats (two orders aboard) and solo boats, each in three moods. */
export const BOATS = ['awning', 'long', 'row'] as const;
export const GUESTS = [1, 2, 3, 4] as const;
export const RIDE_MOODS = ['ok', 'happy', 'angry'] as const;
export type RideMood = (typeof RIDE_MOODS)[number];
/** Amphawa's bosses: one boat each, in the same three moods. */
export const BOSS_BOATS = ['tycoon', 'lady', 'tour', 'chef'] as const;
/** The isekai inn's bosses: each one's poses, everybody they bring, and the captain's ship. */
export const ISEKAI_BOSS_POSES = {
  ninja: ['seal', 'ok', 'eat', 'full', 'wait', 'angry'],
  slime: ['bounce', 'ok', 'order', 'eat', 'angry', 'human'],
  dragon: ['menu', 'fall', 'eat', 'wrong', 'right', 'sulk'],
  captain: ['in', 'ok', 'eat', 'full', 'wait', 'angry'],
  crew: ['goblin', 'elder', 'ogre', 'pink', 'shade', 'mage', '1', '2', '3', '4', '5', '6', '7', '8'],
  boat: ['empty', 'crewed'],
} as const;
/** Past here a boat still waiting for its food is fed up: the shop is falling behind it. */
export const RIDE_ANGRY_X = 960;
export const rideMood = (x: number): RideMood => (x < RIDE_ANGRY_X ? 'ok' : 'angry');
export const CUT_PLAYER = ['suitcase', 'wow', 'apron', 'cheer'] as const;

/** Every picture of one branch's kitchen (docs: art-src/branches/<branch>). */
export function branchArtKeys(b: BranchId): string[] {
  const d = BRANCHES[b];
  return [...new Set([
    `br_${b}_bg`,
    ...d.dishes.map((x) => `br_${b}_dish_${x.id}`),
    ...d.parts.filter((x) => !x.dishPic).map((x) => `br_${b}_part_${x.id}`),
    // raw items in pots wear a part's picture (the cake mix the lava cake's, a syrup its own)
    ...Object.entries(d.potRaws ?? {}).filter(([k]) => k !== ICE).map(([, v]) => `br_${b}_part_${v}`),
    ...(d.stations.some((s) => s.kind === 'blend') ? [ICE_ART.bucket, ICE_ART.scoop] : []),
    ...Array.from({ length: STATION_PICS[b] }, (_, i) => `br_${b}_station_${i}`),
    ...d.trays.map((_, i) => `br_${b}_tray_${i}`),
    ...d.trays.map((t) => itemArt(b, t)),
    ...Object.values(d.bins).flat().map((it) => binArt(b, it)),
    ...d.stations.map((s) => machineArt(b, s.id)),
    ...d.customers.flatMap((c) => MOODS.map((m) => `${c}_${m}`)),
    ...(b === 'amphawa' ? [...RIDE_MOODS.flatMap((m) => [...BOATS.map((x) => `br_amphawa_boat_${x}_${m}`), ...GUESTS.map((n) => `br_amphawa_guest_${n}_${m}`), ...BOSS_BOATS.map((n) => `br_amphawa_boss_${n}_${m}`)]), 'br_amphawa_fan', ...(['boiler', 'griddle', 'charcoal'] as const).flatMap((s) => [1, 2, 3].map((n) => `br_amphawa_machine_${s}_${n}`))] : []),
    ...(b === 'isekai' ? Object.entries(ISEKAI_BOSS_POSES).flatMap(([who, poses]) => poses.map((p) => `br_isekai_boss_${who}_${p}`)) : []),
  ])];
}

/** The opening cutscene's own pictures for a branch (the kitchen ones come from branchArtKeys). */
export function branchCutKeys(b: BranchId): string[] {
  return [`cut_ext_${b}`, `cut_arrive_${b}`, ...CUT_PLAYER.map((p) => `cut_player_${p}`), ...(b === 'amphawa' ? ['br_amphawa_floor'] : [])];
}

/** Every branch picture the cutting script writes. */
export const ALL_BRANCH_KEYS: readonly string[] = [...new Set(BRANCH_IDS.flatMap((b) => [...branchArtKeys(b), ...branchCutKeys(b)]))];

/** The main shop's boss and critic pictures a branch kitchen borrows. */
export const BORROWED_KEYS: readonly string[] = [];

/** The screens that share a branch's pictures; leaving them frees the pictures. */
const BRANCH_SCENES = new Set(['Branch', 'BranchHub', 'BranchMap', 'BranchShop', 'Cutscene']);
export const leavesBranch = (nextScene: string): boolean => !BRANCH_SCENES.has(nextScene);
