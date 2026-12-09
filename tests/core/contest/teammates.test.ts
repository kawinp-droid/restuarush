import { describe, expect, it } from 'vitest';
import { COOK_STATIONS } from '../../../src/core/contest/menu';
import { createStage, plateAdd, plateClear, plateDish, serveTo, tickStage, type StageState } from '../../../src/core/contest/stage';

/** Plates the oldest arrived ticket's dish as fast as the pass allows (no hand time). */
function plateGreedy(s: StageState): void {
  const t = s.tickets.find((x) => x.walkLeft <= 0);
  if (!t) return;
  const dish = s.dishes.find((d) => d.id === t.dish)!;
  if (s.plate.some((c, i) => dish.recipe[i] !== c)) plateClear(s);
  while (s.plate.length < dish.recipe.length && plateAdd(s, dish.recipe[s.plate.length]));
  if (plateDish(s)?.id === t.dish) serveTo(s, t.id);
}

describe('contest teammates', () => {
  it('fill the shelf for open tickets on stations the player does not own', () => {
    const s = createStage(1, 'appetizer', ['fr', 'jp'], ['plate'], 3);
    for (let i = 0; i < 150; i++) tickStage(s, 0.1);
    const onShelf = Object.values(s.shelf).reduce((a, b) => a + b, 0);
    const cooking = COOK_STATIONS.flatMap((st) => s.stations[st]).filter((x) => x.phase !== 'empty').length;
    expect(onShelf + cooking).toBeGreaterThan(0);
  });

  it('never touch the player\'s stations', () => {
    const s = createStage(3, 'main', ['fr', 'th'], ['plate', 'protein', 'sauce'], 5);
    s.hats = 99;
    for (let i = 0; i < 600; i++) tickStage(s, 0.1);
    for (const st of ['protein', 'sauce'] as const) for (const slot of s.stations[st]) expect(slot.phase).toBe('empty');
    expect(s.shelf.steak ?? 0).toBe(0);
    expect(s.shelf.lamb ?? 0).toBe(0);
  });

  it('never let food burn', () => {
    for (const seed of [1, 2, 3]) {
      const s = createStage(1, 'main', ['fr', 'jp'], ['plate'], seed);
      s.hats = 99;
      for (let i = 0; i < 1500; i++) {
        const ev = tickStage(s, 0.1);
        expect(ev.some((e) => e.type === 'burnt')).toBe(false);
      }
    }
  });

  it('round 1: a bot that only plates can clear a stage', () => {
    for (const course of ['appetizer', 'main', 'dessert'] as const) {
      const s = createStage(1, course, ['fr', 'jp'], ['plate'], 11);
      for (let i = 0; i < 1600 && !s.ended; i++) {
        tickStage(s, 0.1);
        plateGreedy(s);
      }
      expect(s.ended).toBe('cleared');
    }
  });
});
