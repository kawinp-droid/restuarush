import { describe, expect, it } from 'vitest';
import { BRANCH_IDS, BRANCHES, type BranchId } from '../../../src/core/branch/data';
import { dishesToGuide, endPractice, guideStep, guideTipId, practiceOrder, practiceTick, servable, snapKitchen, restoreKitchen, whoWants, workPlate, GUIDE_MAX } from '../../../src/core/branch/guide';
import { addToPlate, createKitchen, defaultBranchStats, load, moorBoss, serve, serveFromSlot, serveItem, take, trash, type Kitchen } from '../../../src/core/branch/kitchen';
import { branchLevelSpec } from '../../../src/core/branch/levels';

/** Do what the hand shows, the way a tap does it; returns the steps' texts. */
function follow(k: Kitchen, orderId: number, mistake?: (k: Kitchen, n: number) => void): string[] {
  const seen: string[] = [];
  for (let n = 0; n < 200; n++) {
    mistake?.(k, n);
    const s = guideStep(k, orderId);
    if (!s) return seen;
    if (seen[seen.length - 1] !== s.text) seen.push(s.text);
    const dish = k.orders.find((o) => o.id === orderId)!.dishes[0];
    const plate = workPlate(k, BRANCHES[k.spec.branch].dishes.find((d) => d.id === dish)!.parts);
    if (s.waiting) practiceTick(k, 0.5);
    else if (s.text === 'branch.guide.serveDirect' && 'slot' in s.at) serveFromSlot(k, s.at.slot.station, s.at.slot.i, orderId);
    else if (s.text === 'branch.guide.serveDirect' && 'bin' in s.at) serveItem(k, s.at.bin, orderId);
    else if ('order' in (s.to ?? {})) serve(k, (s.at as { plate: number }).plate, orderId);
    else if ('plate' in s.at) k.plates[s.at.plate].parts = [];
    else if ('bin' in s.at && s.to && 'slot' in s.to) load(k, s.to.slot.station, s.to.slot.i, s.at.bin);
    else if ('bin' in s.at) addToPlate(k, plate, s.at.bin);
    else if ('slot' in s.at) {
      const { station, i } = s.at.slot;
      if (s.text === 'branch.guide.burnt') trash(k, station, i);
      else if (s.text === 'branch.guide.fill') load(k, station, i, s.item!);
      else addToPlate(k, plate, take(k, station, i)!);
    }
  }
  throw new Error(`stuck: ${seen.join(' > ')}`);
}

const dishParts = (id: string): readonly string[] => BRANCHES.beach.dishes.find((d) => d.id === id)!.parts;
const kitchen = (b: BranchId): Kitchen => createKitchen(branchLevelSpec(b, 30), defaultBranchStats(), 7);

describe('branch dish guide', () => {
  for (const b of BRANCH_IDS) {
    for (const d of BRANCHES[b].dishes) {
      it(`${b}: following the hand serves ${d.id}`, () => {
        const k = kitchen(b);
        const o = practiceOrder(k, d.id);
        const steps = follow(k, o.id);
        // a one-part dish (a drink, plain soft serve, dango) goes straight to the customer, no plate
        expect(steps[steps.length - 1]).toBe(d.parts.length === 1 ? 'branch.guide.serveDirect' : 'branch.guide.serve');
        expect(k.orders).toHaveLength(0);
      });
    }
  }

  it('a ruined plate and a burnt grill are shown and cleared', () => {
    const k = kitchen('beach');
    const o = practiceOrder(k, 'grilled_seafood');
    const steps = follow(k, o.id, (kk, n) => {
      if (n === 0) kk.plates[0].parts = [dishParts('fish_chips')[0], dishParts('mango_smoothie')[0]];
      if (n === 1) Object.assign(kk.stations.grill[0], { phase: 'burnt', part: dishParts('grilled_seafood')[0] });
    });
    expect(steps.slice(0, 2)).toEqual(['branch.guide.trash', 'branch.guide.burnt']);
    expect(k.orders).toHaveLength(0);
  });

  it('practice ticks cook only: no clock, patience or new customers', () => {
    const k = kitchen('amphawa');
    const o = practiceOrder(k, BRANCHES.amphawa.unlockOrder[0]);
    expect(o.x).toBe(420);
    practiceTick(k, 30);
    expect(k.time).toBe(0);
    expect(k.orders).toHaveLength(1);
    expect(k.orders[0].patience).toBe(9999);
  });

  it('end of practice gives a clean round', () => {
    const k = kitchen('beach');
    const o = practiceOrder(k, 'fish_chips');
    follow(k, o.id);
    endPractice(k);
    expect(k.coins).toBe(0);
    expect(k.combo).toBe(0);
    expect(k.orders).toHaveLength(0);
  });

  it('guides unseen dishes only, at most GUIDE_MAX per round', () => {
    const menu = ['a', 'b', 'c', 'd', 'e'];
    expect(dishesToGuide(menu, [guideTipId('a')])).toEqual(['b', 'c', 'd'].slice(0, GUIDE_MAX));
    expect(dishesToGuide(menu, menu.map(guideTipId))).toEqual([]);
  });
});

describe('who a dish goes to', () => {
  it('the most impatient customer who wants it', () => {
    const k = kitchen('beach');
    const [a, b] = [practiceOrder(k, k.spec.menu[0]), practiceOrder(k, k.spec.menu[0])];
    k.orders = [a, b];
    const dish = a.dishes[0];
    b.patience = 5;
    expect(whoWants(k, dish, null)).toBe(b.id);
    expect(whoWants(k, 'nothing', null)).toBeNull();
  });

  it('during a lesson only the practice customer can be served, so a replay never tells the dragon\'s secret', () => {
    const k = createKitchen(branchLevelSpec('isekai', 30), defaultBranchStats(), 7);
    moorBoss(k);
    const dragon = k.orders[0];
    for (const dish of k.spec.menu) {
      const snap = snapKitchen(k);
      const o = practiceOrder(k, dish);
      expect(whoWants(k, dish, o.id)).toBe(o.id);
      expect(servable(dragon, o.id)).toBe(false);
      expect(servable(o, o.id)).toBe(true);
      restoreKitchen(k, snap);
    }
    expect(servable(dragon, null)).toBe(true);
  });
});
