import type { KitchenStats } from './types';

/** Shop decor: five spots on the wall, three pieces each (pictures have six); one piece per spot is up at a time. */
export const DECOR_SPOTS = ['lamp', 'plant', 'frame', 'neon', 'counter'] as const;
export type DecorSpot = (typeof DECOR_SPOTS)[number];
export type DecorId = `${DecorSpot}_${1 | 2 | 3}` | `frame_${4 | 5 | 6}`;

export interface DecorDef {
  id: DecorId;
  spot: DecorSpot;
  cost: number;
  /** Size of the effect: what it means depends on the spot (see applyDecor). */
  power: number;
}

const COSTS = [120, 300, 700, 1200, 1800, 2600];
/** Per spot, the power of pieces 1..3. */
const POWER: Record<DecorSpot, number[]> = {
  lamp: [0.06, 0.12, 0.18], // customers arrive this much sooner
  plant: [0.06, 0.12, 0.18], // customers wait this much longer
  frame: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6], // tips grow by this much; 4-6 are the owner's own pictures
  neon: [0.04, 0.08, 0.12], // chance a customer is a VIP, once VIPs come at all
  counter: [0.25, 0.5, 0.75], // share of the combo kept when a customer walks out
};

export const DECOR: DecorDef[] = DECOR_SPOTS.flatMap((spot) =>
  POWER[spot].map((_, i) => ({ id: `${spot}_${i + 1}` as DecorId, spot, cost: COSTS[i], power: POWER[spot][i] })));

export const decorDef = (id: DecorId): DecorDef => DECOR.find((d) => d.id === id)!;

export interface DecorState {
  owned: DecorId[];
  equipped: Partial<Record<DecorSpot, DecorId>>;
}

export const defaultDecor = (): DecorState => ({ owned: [], equipped: {} });

/** The kitchen stats with the equipped pieces' effects added. */
export function applyDecor(stats: KitchenStats, equipped: Partial<Record<DecorSpot, DecorId>>): KitchenStats {
  const s = { ...stats };
  for (const id of Object.values(equipped)) {
    if (!id) continue;
    const { spot, power } = decorDef(id);
    if (spot === 'lamp') s.spawnMult *= 1 - power;
    else if (spot === 'plant') s.patienceMult += power;
    else if (spot === 'frame') s.tipMult += power;
    else if (spot === 'neon') s.vipBonus += power;
    else s.comboKeep = Math.max(s.comboKeep, power);
  }
  return s;
}

interface WithDecor { coins: number; decor: DecorState }

/** Buy a piece and put it up. Null when already owned or too dear. */
export function buyDecor<T extends WithDecor>(save: T, id: DecorId): T | null {
  const def = DECOR.find((d) => d.id === id);
  if (!def || save.decor.owned.includes(id) || save.coins < def.cost) return null;
  return {
    ...save,
    coins: save.coins - def.cost,
    decor: { owned: [...save.decor.owned, id], equipped: { ...save.decor.equipped, [def.spot]: id } },
  };
}

/** Put up a piece already owned, replacing whatever was in its spot. */
export function equipDecor<T extends WithDecor>(save: T, id: DecorId): T | null {
  if (!save.decor.owned.includes(id)) return null;
  return { ...save, decor: { ...save.decor, equipped: { ...save.decor.equipped, [decorDef(id).spot]: id } } };
}

const isId = (v: unknown): v is DecorId => DECOR.some((d) => d.id === v);

export function parseDecor(raw: unknown): DecorState {
  const out = defaultDecor();
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as { owned?: unknown; equipped?: unknown };
  if (Array.isArray(r.owned)) out.owned = [...new Set(r.owned.filter(isId))];
  if (typeof r.equipped === 'object' && r.equipped !== null) {
    for (const spot of DECOR_SPOTS) {
      const id = (r.equipped as Record<string, unknown>)[spot];
      if (isId(id) && out.owned.includes(id) && decorDef(id).spot === spot) out.equipped[spot] = id;
    }
  }
  return out;
}
