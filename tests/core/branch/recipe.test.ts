import { describe, expect, it } from 'vitest';
import { BRANCH_IDS, BRANCHES, branchRecipe, ICE } from '../../../src/core/branch/data';

describe('pause screen recipes (v0.7.0): what goes into each dish', () => {
  it('a plated dish lists its parts', () => {
    expect(branchRecipe('beach', 'grilled_seafood')).toEqual(['grilled_shrimp', 'grilled_squid', 'seafood_sauce']);
    expect(branchRecipe('kyoto', 'yakitori')).toEqual(['yakitori_grilled', 'yakitori_grilled']);
  });
  it('a blended drink lists ice + its flavour', () => {
    expect(branchRecipe('beach', 'mango_smoothie')).toEqual([ICE, 'mango']);
  });
  it('every dish of every branch has a recipe of 1-4 items', () => {
    for (const b of BRANCH_IDS) for (const d of BRANCHES[b].dishes) {
      const r = branchRecipe(b, d.id);
      expect(r.length, `${b}/${d.id}`).toBeGreaterThan(0);
      expect(r.length).toBeLessThanOrEqual(4);
    }
  });
});
