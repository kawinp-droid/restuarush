import { expect, test } from 'vitest';
import { applyDecor, buyDecor, DECOR, DECOR_SPOTS, equipDecor, parseDecor } from '../../src/core/decor';
import { createCustomer } from '../../src/core/customers';
import { getLevelSpec } from '../../src/core/levels';
import { createRng } from '../../src/core/rng';
import { createRound, tick } from '../../src/core/round';
import { defaultSave, loadSave, SAVE_KEY } from '../../src/core/save';
import { baseKitchenStats } from '../../src/core/upgrades';
import { baseStats } from './helpers';

test('five spots, three pieces each (six pictures), dearer pieces do more', () => {
  expect(DECOR_SPOTS).toEqual(['lamp', 'plant', 'frame', 'neon', 'counter']);
  for (const spot of DECOR_SPOTS) {
    const items = DECOR.filter((d) => d.spot === spot).slice(0, 3);
    expect(items.map((d) => d.id)).toEqual([`${spot}_1`, `${spot}_2`, `${spot}_3`]);
    expect(items[0].cost).toBeLessThan(items[1].cost);
    expect(items[1].cost).toBeLessThan(items[2].cost);
    expect(items[0].power).toBeLessThan(items[2].power);
  }
});

test('equipped decor changes the kitchen stats, owned-but-stored decor does not', () => {
  const base = baseKitchenStats();
  expect(base.spawnMult).toBe(1);
  expect(base.vipBonus).toBe(0);
  expect(base.comboKeep).toBe(0);
  const s = applyDecor(base, { lamp: 'lamp_3', plant: 'plant_1', frame: 'frame_2', neon: 'neon_1', counter: 'counter_2' });
  expect(s.spawnMult).toBeLessThan(1);
  expect(s.patienceMult).toBeGreaterThan(base.patienceMult);
  expect(s.tipMult).toBeGreaterThan(base.tipMult);
  expect(s.vipBonus).toBeGreaterThan(0);
  expect(s.comboKeep).toBe(0.5);
  expect(base.spawnMult).toBe(1); // the input is not changed
  expect(applyDecor(base, {})).toEqual(base);
});

test('buying takes coins once and puts the piece up; equipping swaps within its spot', () => {
  const rich = { ...defaultSave(), coins: 2000 };
  const a = buyDecor(rich, 'plant_2')!;
  const cost = DECOR.find((d) => d.id === 'plant_2')!.cost;
  expect(a.coins).toBe(2000 - cost);
  expect(a.decor.owned).toEqual(['plant_2']);
  expect(a.decor.equipped.plant).toBe('plant_2');
  expect(buyDecor(a, 'plant_2')).toBeNull();
  expect(buyDecor({ ...defaultSave(), coins: 10 }, 'plant_2')).toBeNull();
  const b = buyDecor(a, 'plant_1')!;
  expect(b.decor.equipped.plant).toBe('plant_1');
  const c = equipDecor(b, 'plant_2')!;
  expect(c.decor.equipped.plant).toBe('plant_2');
  expect(c.coins).toBe(b.coins);
  expect(equipDecor(c, 'lamp_1')).toBeNull(); // not owned
});

test('saved decor is read back; unknown pieces are dropped', () => {
  const raw = JSON.stringify({ version: 2, decor: { owned: ['lamp_1', 'dragon_9'], equipped: { lamp: 'lamp_1', plant: 'plant_3' } } });
  expect(loadSave({ getItem: (k) => (k === SAVE_KEY ? raw : null) }).decor).toEqual({ owned: ['lamp_1'], equipped: { lamp: 'lamp_1' } });
  expect(defaultSave().decor).toEqual({ owned: [], equipped: {} });
  expect(parseDecor('x')).toEqual({ owned: [], equipped: {} });
});

/** Tick until the first customer arrives (one tick is capped at a short step). */
function firstCustomer(s: ReturnType<typeof createRound>): void {
  while (s.slots.every((c) => c === null)) tick(s, 0.05);
}

test('lamps bring customers sooner', () => {
  const gap = (spawnMult: number) => {
    const s = createRound(5, { ...baseStats, spawnMult }, 7);
    firstCustomer(s);
    return s.nextSpawnIn;
  };
  expect(gap(0.8)).toBeCloseTo(gap(1) * 0.8, 5);
});

test('the counter piece keeps part of the combo when a customer walks out', () => {
  const s = createRound(5, { ...baseStats, comboKeep: 0.5 }, 7);
  firstCustomer(s);
  s.combo = 6;
  const slot = s.slots.findIndex((c) => c !== null);
  s.slots[slot]!.patienceLeft = 0.01;
  tick(s, 0.05);
  expect(s.combo).toBe(3);
});

test('neon signs bring more VIPs, but only once VIPs come at all', () => {
  const vips = (level: number, bonus: number) => {
    const rng = createRng(11);
    let n = 0;
    for (let i = 0; i < 400; i++) if (createCustomer(i, getLevelSpec(level), rng, 1, bonus).type === 'impatient') n++;
    return n;
  };
  expect(vips(26, 0.3)).toBeGreaterThan(vips(26, 0) + 60);
  expect(vips(2, 0.3)).toBe(0);
});

test('three more pictures, dearer and with bigger tips', () => {
  const extra = DECOR.filter((d) => ['frame_4', 'frame_5', 'frame_6'].includes(d.id));
  expect(extra.map((d) => [d.id, d.spot, d.cost, d.power])).toEqual([
    ['frame_4', 'frame', 1200, 0.4], ['frame_5', 'frame', 1800, 0.5], ['frame_6', 'frame', 2600, 0.6],
  ]);
  expect(DECOR.filter((d) => d.spot === 'lamp')).toHaveLength(3);
  expect(parseDecor({ owned: ['frame_5'], equipped: { frame: 'frame_5' } }).equipped.frame).toBe('frame_5');
});
