import { UPGRADE_COST_GROWTH } from '../config';
import { applyDecor, DECOR, decorDef, type DecorId } from '../decor';
import type { SaveData } from '../save';
import type { KitchenStats } from '../types';
import { BRANCHES, needsTwoMachines, stationsFor, type BranchId } from './data';
import { defaultBranchStats, type BranchStats } from './kitchen';
import type { BranchSave } from './progress';

/** Upgrades bought for one branch (the wallet is shared; the levels are the branch's own). */
export interface BranchUpgradeDef { id: string; maxLevel: number; baseCost: number; apply: (s: BranchStats, level: number) => void }

/** A branch's prices are the main shop's times this. */
export const BRANCH_COST_SCALE: Record<BranchId, number> = { beach: 20, kyoto: 25, rooftop: 30, amphawa: 35, isekai: 40 };

/** Main-shop base costs these copy: station speed, an extra plate, burn time, tip jar. */
const SPEED = { max: 4, cost: 50 };
const PLATES = { max: 2, cost: 250 };
const BURN = { max: 3, cost: 60 };
const TIPS = { max: 3, cost: 300 };
/** A second fryer / boiler, or a third grill / oven spot, like the main shop's fryer2 and grillSlots. */
const MORE = { max: 1, cost: 250 };

export function branchUpgrades(b: BranchId): BranchUpgradeDef[] {
  const k = BRANCH_COST_SCALE[b];
  const speeds = BRANCHES[b].stations.filter((s) => s.kind !== 'shelf').map((s): BranchUpgradeDef => ({
    id: `speed_${s.id}`, maxLevel: SPEED.max, baseCost: SPEED.cost * k,
    apply: (st, l) => { st.cookMult = { ...st.cookMult, [s.id]: 0.85 ** l }; },
  }));
  const more = BRANCHES[b].stations
    // Amphawa's griddle and charcoal grill top out at two spots, so the extra-spot upgrade is not sold there
    .filter((s) => (s.kind === 'batch' || s.kind === 'grill' || s.kind === 'oven') && !(b === 'amphawa' && (s.id === 'griddle' || s.id === 'charcoal')))
    .map((s): BranchUpgradeDef => ({
      id: `more_${s.id}`, maxLevel: MORE.max, baseCost: MORE.cost * k,
      apply: (st, l) => { st.extraSlots = { ...st.extraSlots, [s.id]: l }; },
    }));
  return [
    ...more,
    ...speeds,
    // Amphawa serves on three plates at most, so its plate upgrade buys one (the other branches buy two)
    { id: 'plates', maxLevel: b === 'amphawa' ? 1 : PLATES.max, baseCost: PLATES.cost * k, apply: (st, l) => { st.plates += l; } },
    { id: 'burn', maxLevel: BURN.max, baseCost: BURN.cost * k, apply: (st, l) => { st.burnMult += 0.3 * l; } },
    { id: 'tipJar', maxLevel: TIPS.max, baseCost: TIPS.cost * k, apply: (st, l) => { st.tipMult += 0.1 * l; } },
    // Amphawa only: the woven fan you drag onto a stove to make its food cook faster
    ...(b === 'amphawa' ? [{ id: 'fan', maxLevel: 1, baseCost: MORE.cost * k, apply: (st: BranchStats, l: number) => { st.fan = l > 0; } } satisfies BranchUpgradeDef] : []),
  ];
}

/**
 * The upgrades the shop shows, opening as the branch does (like the main shop's `requires`): a
 * station's upgrades once a dish on the open menu uses it, burn time once something can burn. A
 * second machine a dish already gives free is not sold.
 */
export function shownBranchUpgrades(b: BranchId, menu: readonly string[]): BranchUpgradeDef[] {
  const used = stationsFor(b, menu);
  const burns = BRANCHES[b].stations.some((s) => used.has(s.id) && s.burnSec !== null);
  return branchUpgrades(b).filter((u) => {
    const [kind, station] = u.id.split(/_(.+)/);
    if (kind === 'speed') return used.has(station);
    if (kind === 'more') return used.has(station) && !needsTwoMachines(b, station, menu);
    if (u.id === 'burn') return burns;
    return true;
  });
}

const round5 = (n: number) => Math.round(n / 5) * 5;

/** Cost of the next level from `level`; null at max or for an unknown id. */
export function branchUpgradeCost(b: BranchId, id: string, level: number): number | null {
  const def = branchUpgrades(b).find((u) => u.id === id);
  if (!def || level >= def.maxLevel) return null;
  return round5(def.baseCost * UPGRADE_COST_GROWTH ** level);
}

export const branchDecorCost = (b: BranchId, id: DecorId): number => decorDef(id).cost * BRANCH_COST_SCALE[b];

const withBranch = (save: SaveData, b: BranchId, br: BranchSave, coins: number): SaveData => ({ ...save, coins, branches: { ...save.branches, [b]: br } });

export function buyBranchUpgrade(save: SaveData, b: BranchId, id: string): SaveData | null {
  const br = save.branches[b];
  const cur = br.upgrades[id] ?? 0;
  const cost = branchUpgradeCost(b, id, cur);
  if (cost === null || save.coins < cost) return null;
  return withBranch(save, b, { ...br, upgrades: { ...br.upgrades, [id]: cur + 1 } }, save.coins - cost);
}

/** Buy a decor piece for this branch and put it up. Null when owned already or too dear. */
export function buyBranchDecor(save: SaveData, b: BranchId, id: DecorId): SaveData | null {
  const br = save.branches[b];
  if (!DECOR.some((d) => d.id === id) || br.decor.owned.includes(id)) return null;
  const cost = branchDecorCost(b, id);
  if (save.coins < cost) return null;
  const decor = { owned: [...br.decor.owned, id], equipped: { ...br.decor.equipped, [decorDef(id).spot]: id } };
  return withBranch(save, b, { ...br, decor }, save.coins - cost);
}

export function equipBranchDecor(save: SaveData, b: BranchId, id: DecorId): SaveData | null {
  const br = save.branches[b];
  if (!br.decor.owned.includes(id)) return null;
  return withBranch(save, b, { ...br, decor: { ...br.decor, equipped: { ...br.decor.equipped, [decorDef(id).spot]: id } } }, save.coins);
}

/** The kitchen stats of a branch with its upgrades and decor. */
export function branchStats(save: SaveData, b: BranchId): BranchStats {
  const br = save.branches[b];
  const s = defaultBranchStats();
  for (const u of branchUpgrades(b)) {
    const l = Math.min(br.upgrades[u.id] ?? 0, u.maxLevel);
    if (l > 0) u.apply(s, l);
  }
  // decor touches the fields both kinds of stats share (spawn, patience, tips, VIP, combo kept)
  const d = applyDecor(s as unknown as KitchenStats, br.decor.equipped) as unknown as BranchStats;
  return { ...s, extraSlots: s.extraSlots, spawnMult: d.spawnMult, patienceMult: d.patienceMult, tipMult: d.tipMult, vipBonus: d.vipBonus, comboKeep: d.comboKeep };
}
