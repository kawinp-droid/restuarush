import { describe, expect, it } from 'vitest';
import { BRANCH_IDS, BRANCHES } from '../../../src/core/branch/data';
import { defaultBranchStats } from '../../../src/core/branch/kitchen';
import {
  BRANCH_COST_SCALE, branchDecorCost, branchStats, branchUpgradeCost, branchUpgrades, buyBranchDecor, buyBranchUpgrade, equipBranchDecor,
} from '../../../src/core/branch/upgrades';
import { decorDef } from '../../../src/core/decor';
import { defaultSave, type SaveData } from '../../../src/core/save';

const rich = (): SaveData => ({ ...defaultSave(), coins: 1e7 });

describe('branch upgrades', () => {
  it.each(BRANCH_IDS)('%s: a speed upgrade per cooking station, plus plates, burn and tip jar', (b) => {
    const ids = branchUpgrades(b).map((u) => u.id);
    for (const s of BRANCHES[b].stations) if (s.kind !== 'shelf') expect(ids).toContain(`speed_${s.id}`);
    expect(ids).toEqual(expect.arrayContaining(['plates', 'burn', 'tipJar']));
  });

  it('costs scale with the branch', () => {
    expect(BRANCH_COST_SCALE).toEqual({ beach: 20, kyoto: 25, rooftop: 30, amphawa: 35, isekai: 40 });
    expect(branchUpgradeCost('kyoto', 'plates', 0)! / branchUpgradeCost('beach', 'plates', 0)!).toBeCloseTo(25 / 20, 1);
    expect(branchDecorCost('amphawa', 'lamp_1')).toBe(decorDef('lamp_1').cost * 35);
  });

  it('a buy takes coins only from the wallet and leaves other branches and the main shop alone', () => {
    const s = rich();
    s.upgrades = { grillSpeed: 2 };
    const after = buyBranchUpgrade(s, 'beach', 'speed_grill')!;
    expect(after.coins).toBe(s.coins - branchUpgradeCost('beach', 'speed_grill', 0)!);
    expect(after.branches.beach.upgrades.speed_grill).toBe(1);
    expect(after.branches.kyoto).toEqual(s.branches.kyoto);
    expect(after.upgrades).toEqual(s.upgrades);
    expect(after.decor).toEqual(s.decor);
    const d = buyBranchDecor(after, 'kyoto', 'plant_1')!;
    expect(d.branches.kyoto.decor.owned).toEqual(['plant_1']);
    expect(d.branches.kyoto.decor.equipped.plant).toBe('plant_1');
    expect(d.decor).toEqual(s.decor);
    expect(d.branches.beach.decor).toEqual(s.branches.beach.decor);
    expect(buyBranchDecor(d, 'kyoto', 'plant_1')).toBeNull();
    expect(equipBranchDecor(d, 'beach', 'plant_1')).toBeNull();
    expect(equipBranchDecor(d, 'kyoto', 'plant_1')).not.toBeNull();
  });

  it('refused at max level or when coins are short', () => {
    let s = rich();
    const def = branchUpgrades('beach').find((u) => u.id === 'plates')!;
    for (let i = 0; i < def.maxLevel; i++) s = buyBranchUpgrade(s, 'beach', 'plates')!;
    expect(buyBranchUpgrade(s, 'beach', 'plates')).toBeNull();
    expect(buyBranchUpgrade({ ...defaultSave(), coins: 10 }, 'beach', 'burn')).toBeNull();
    expect(buyBranchDecor({ ...defaultSave(), coins: 10 }, 'beach', 'lamp_1')).toBeNull();
    expect(buyBranchUpgrade(rich(), 'beach', 'nope')).toBeNull();
  });

  it('a fryer or boiler can buy one more machine, which the kitchen then has', async () => {
    const { createKitchen } = await import('../../../src/core/branch/kitchen');
    const { branchLevelSpec } = await import('../../../src/core/branch/levels');
    expect(branchUpgrades('beach').map((u) => u.id)).toContain('more_fryer');
    expect(branchUpgrades('kyoto').map((u) => u.id)).toContain('more_boiler');
    expect(branchUpgrades('beach').map((u) => u.id)).toContain('more_grill');
    expect(branchUpgrades('beach').map((u) => u.id)).not.toContain('more_blender');
    let s: SaveData = { ...defaultSave(), coins: 1e9 };
    s = { ...s, branches: { ...s.branches, beach: { ...s.branches.beach, upgrades: { more_fryer: 1 } } } };
    const k = createKitchen(branchLevelSpec('beach', 20), branchStats(s, 'beach'), 1);
    expect(k.stations.fryer).toHaveLength(BRANCHES.beach.stations.find((x) => x.id === 'fryer')!.slots + 1);
    expect(branchUpgradeCost('beach', 'more_fryer', 1)).toBeNull();
  });

  it('a kitchen starts with one fryer, and gets a second free once fish & chips is on the menu', async () => {
    const { createKitchen, defaultBranchStats } = await import('../../../src/core/branch/kitchen');
    const { branchLevelSpec } = await import('../../../src/core/branch/levels');
    const at = (b: 'beach' | 'amphawa', level: number) => createKitchen(branchLevelSpec(b, level), defaultBranchStats(), 1);
    expect(at('beach', 1).stations.fryer).toHaveLength(1);
    expect(branchLevelSpec('beach', 6).menu).not.toContain('fish_chips');
    expect(at('beach', 6).stations.fryer).toHaveLength(1);
    expect(branchLevelSpec('beach', 7).menu).toContain('fish_chips');
    expect(at('beach', 7).stations.fryer).toHaveLength(2);
    expect(at('amphawa', 1).stations.boiler).toHaveLength(1);
    expect(at('amphawa', 10).stations.boiler).toHaveLength(2);
    expect(at('beach', 1).stations.blender).toHaveLength(2);
  });

  it('amphawa keeps the griddle and the charcoal grill at two spots, and sells the woven fan instead', async () => {
    const { createKitchen } = await import('../../../src/core/branch/kitchen');
    const { branchLevelSpec } = await import('../../../src/core/branch/levels');
    const ids = branchUpgrades('amphawa').map((u) => u.id);
    expect(ids).not.toContain('more_griddle');
    expect(ids).not.toContain('more_charcoal');
    expect(ids).toContain('more_boiler');
    expect(ids).toContain('fan');
    expect(branchUpgrades('beach').map((u) => u.id)).not.toContain('fan');
    const s: SaveData = { ...defaultSave(), coins: 1e9 };
    s.branches.amphawa.upgrades = { more_griddle: 3, more_charcoal: 3 };
    const k = createKitchen(branchLevelSpec('amphawa', 20), branchStats(s, 'amphawa'), 1);
    expect(k.stations.griddle).toHaveLength(2);
    expect(k.stations.charcoal).toHaveLength(2);
  });

  it('the fan upgrade is bought once and reaches the kitchen stats', async () => {
    const { branchLevelSpec } = await import('../../../src/core/branch/levels');
    expect(branchLevelSpec('amphawa', 1).menu.length).toBeGreaterThan(0);
    expect(branchStats(rich(), 'amphawa').fan).toBe(false);
    const s = buyBranchUpgrade(rich(), 'amphawa', 'fan')!;
    expect(s.branches.amphawa.upgrades.fan).toBe(1);
    expect(branchStats(s, 'amphawa').fan).toBe(true);
    expect(buyBranchUpgrade(s, 'amphawa', 'fan')).toBeNull();
  });

  it('amphawa serves on at most three plates, upgrade included', () => {
    const def = (b: 'beach' | 'amphawa') => branchUpgrades(b).find((u) => u.id === 'plates')!;
    expect(def('amphawa').maxLevel).toBe(1);
    expect(def('beach').maxLevel).toBe(2);
    expect(branchStats(rich(), 'amphawa').plates).toBe(2);
    const bought = buyBranchUpgrade(rich(), 'amphawa', 'plates')!;
    expect(branchStats(bought, 'amphawa').plates).toBe(3);
    expect(buyBranchUpgrade(bought, 'amphawa', 'plates')).toBeNull();
    // a save that already bought the old second plate level is clamped to three
    const old: SaveData = { ...defaultSave(), coins: 1e9 };
    old.branches.amphawa.upgrades = { plates: 2 };
    expect(branchStats(old, 'amphawa').plates).toBe(3);
  });

  it('the shop shows a station upgrades once its dishes are open', async () => {
    const { shownBranchUpgrades } = await import('../../../src/core/branch/upgrades');
    const { branchLevelSpec } = await import('../../../src/core/branch/levels');
    const ids = (level: number) => shownBranchUpgrades('beach', branchLevelSpec('beach', level).menu).map((u) => u.id);
    // level 1: smoothies and grilled seafood only
    expect(ids(1)).toEqual(expect.arrayContaining(['speed_blender', 'speed_grill', 'more_grill', 'plates', 'burn', 'tipJar']));
    expect(ids(1)).not.toContain('speed_fryer');
    expect(ids(1)).not.toContain('speed_softserve');
    expect(ids(4)).toContain('speed_softserve');
    // the fryer opens with fish & chips, which brings its second machine: not sold
    expect(ids(7)).toContain('speed_fryer');
    expect(ids(7)).not.toContain('more_fryer');
  });

  it('branchStats applies speed, plates, burn, tips and decor', () => {
    let s = rich();
    s = buyBranchUpgrade(s, 'beach', 'speed_grill')!;
    s = buyBranchUpgrade(s, 'beach', 'plates')!;
    s = buyBranchUpgrade(s, 'beach', 'burn')!;
    s = buyBranchUpgrade(s, 'beach', 'tipJar')!;
    s = buyBranchDecor(s, 'beach', 'plant_2')!;
    const st = branchStats(s, 'beach');
    const base = defaultBranchStats();
    expect(st.cookMult.grill).toBeLessThan(1);
    expect(st.plates).toBe(base.plates + 1);
    expect(st.burnMult).toBeGreaterThan(1);
    expect(st.tipMult).toBeGreaterThan(1);
    expect(st.patienceMult).toBeCloseTo(1 + decorDef('plant_2').power);
    expect(branchStats(s, 'kyoto')).toEqual(base);
  });
});
