import type { KitchenStats } from '../../src/core/types';

export const baseStats: KitchenStats = {
  grillCookSec: 4, grillSlots: 2, grillBurnSec: 5, fryerSec: 5, chickenSec: 8, fryerPortions: 2, fryers: 1,
  sodaFillSec: 3, ovenBakeSec: 6, ovenBurnSec: 6, patienceMult: 1, tipMult: 1, customerSlots: 3,
  plates: 1, sodaCups: 1, ovens: 1, pizzaBoards: 1, iceMachines: 1, openSec: 30,
  spawnMult: 1, vipBonus: 0, comboKeep: 0, recipe: {},
};

export function run(steps: number, dt: number, fn: (dt: number) => void): void {
  for (let i = 0; i < steps; i++) fn(dt);
}
