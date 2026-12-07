import { expect, test } from 'vitest';
import { createDelivery, createRegular } from '../../src/core/customers';
import { getLevelSpec } from '../../src/core/levels';
import { addFriendship, friendLevel, FRIEND_REWARDS, FRIEND_STEPS, parseFriends, pickRegular, REGULARS } from '../../src/core/regulars';
import { createRng } from '../../src/core/rng';
import { answerCall, createRound, serve, tick } from '../../src/core/round';
import { CALL_RING_SEC, DELIVERY_FINE, RIDER_ARRIVE_SEC } from '../../src/core/regulars';
import { itemPrice } from '../../src/core/economy';
import { baseStats } from './helpers';

test('four regulars: three walk in with a favourite, the rider comes for deliveries', () => {
  expect(REGULARS.map((r) => r.id)).toEqual(['grandma', 'boy', 'rider', 'office']);
  expect(REGULARS.map((r) => r.favorite)).toEqual(['soda', 'fries', null, 'pizza']);
});

test('a regular always orders their favourite', () => {
  const rng = createRng(3);
  for (let i = 0; i < 50; i++) {
    const c = createRegular(i, 'office', getLevelSpec(20), rng, 1, 0);
    expect(c.regular).toBe('office');
    expect(c.order.items[0].kind).toBe('pizza');
  }
});

test('only regulars whose favourite is on the menu and who are not already here come in', () => {
  const rng = createRng(5);
  const seen = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const r = pickRegular(getLevelSpec(5), rng, []);
    if (r) seen.add(r);
  }
  expect([...seen]).toEqual(['boy']); // level 5: fries yes, soda and pizza not yet
  for (let i = 0; i < 2000; i++) expect(pickRegular(getLevelSpec(5), rng, ['boy'])).toBeNull();
});

test('friendship grows one per visit and pays a reward at each heart', () => {
  expect(friendLevel(0)).toBe(0);
  expect(friendLevel(FRIEND_STEPS[0])).toBe(1);
  expect(friendLevel(FRIEND_STEPS[2] + 50)).toBe(3);
  const { friends, rewards } = addFriendship({ boy: FRIEND_STEPS[0] - 1 }, { boy: 2, rider: 1 });
  expect(friends).toEqual({ boy: FRIEND_STEPS[0] + 1, rider: 1 });
  expect(rewards).toEqual([{ id: 'boy', level: 1, coins: FRIEND_REWARDS[0] }]);
  expect(parseFriends({ boy: 4, dragon: 9, office: -1 })).toEqual({ boy: 4 });
});

test('closer regulars tip more', () => {
  const rng = createRng(1);
  expect(createRegular(1, 'boy', getLevelSpec(5), rng, 1, 0).tipMult).toBe(1);
  expect(createRegular(2, 'boy', getLevelSpec(5), rng, 1, 3).tipMult).toBeGreaterThan(1);
});

/** A round with one delivery in slot 0 and nobody else coming. */
function deliveryRound() {
  const s = createRound(10, baseStats, 7, { seconds: 200 });
  s.nextSpawnIn = 999;
  const d = createDelivery(1, getLevelSpec(10), createRng(2), 1, 0);
  s.slots[0] = d;
  return { s, d };
}

test('a delivery ticket comes first; the rider shows up 5 s later and waits like any customer', () => {
  const { s, d } = deliveryRound();
  expect(d.regular).toBe('rider');
  expect(d.delivery!.arriveIn).toBe(RIDER_ARRIVE_SEC);
  expect(RIDER_ARRIVE_SEC).toBe(5);
  const spec = getLevelSpec(10);
  expect(d.patienceMax).toBeCloseTo(spec.patienceSec * (1 + 0.4 * (d.order.items.length - 1)));
  const arriveIn = d.delivery!.arriveIn;
  let events: ReturnType<typeof tick> = [];
  while (d.delivery!.arriveIn > 0) events = tick(s, 0.1);
  expect(d.patienceLeft).toBe(d.patienceMax); // no waiting before he arrives
  expect(events).toContainEqual({ type: 'rider', slot: 0 });
  expect(s.timeLeft).toBeCloseTo(200 - arriveIn, 0);
});

test('a bag packed before the rider comes is taken the moment he arrives, at full tip', () => {
  const { s, d } = deliveryRound();
  for (const it of d.order.items) expect(serve(s, 0, it).result).not.toBe('rejected');
  expect(s.slots[0]).toBe(d); // still waiting for the rider
  let paid = false;
  for (let i = 0; i < 300 && !paid; i++) paid = tick(s, 0.1).some((e) => e.type === 'paid' && e.slot === 0);
  expect(paid).toBe(true);
  expect(s.slots[0]).toBeNull();
  expect(s.coins).toBeGreaterThan(0);
  expect(s.tally.regulars).toEqual({ rider: 1 });
});

test('if the rider leaves without the bag, the shop pays a fine', () => {
  const { s, d } = deliveryRound();
  s.coins = 100;
  const base = d.order.items.reduce((n, it) => n + itemPrice(it), 0);
  let left: ReturnType<typeof tick>[number] | undefined;
  for (let i = 0; i < 1500 && !left; i++) left = tick(s, 0.1).find((e) => e.type === 'leave');
  expect(left).toMatchObject({ type: 'leave', slot: 0, fine: Math.round(base * DELIVERY_FINE) });
  expect(s.coins).toBe(100 - Math.round(base * DELIVERY_FINE));
  expect(s.tally.regulars).toEqual({});
  expect(s.lost).toBe(1);
});

test('the fine never takes coins below zero', () => {
  const { s } = deliveryRound();
  for (let i = 0; i < 1500; i++) tick(s, 0.1);
  expect(s.coins).toBe(0);
});

test('deliveries start at level 8 and only one is out at a time; regulars visit too', () => {
  const count = (level: number) => {
    let deliveries = 0, regulars = 0, maxOut = 0;
    for (let seed = 0; seed < 40; seed++) {
      const s = createRound(level, baseStats, seed);
      for (let i = 0; i < 450; i++) {
        for (const e of tick(s, 0.1)) {
          // the phone is answered at once here
          if (e.type === 'call') { deliveries++; continue; }
          if (e.type !== 'arrive') continue;
          if (e.customer.regular) regulars++;
          // nobody is served here, so the slots fill: drop arrivals to keep spawning
          const slot = e.slot;
          if (!e.customer.delivery) s.slots[slot] = null;
        }
        if (s.call) answerCall(s);
        maxOut = Math.max(maxOut, s.slots.filter((c) => c?.delivery).length + (s.call ? 1 : 0));
      }
    }
    return { deliveries, regulars, maxOut };
  };
  expect(count(7).deliveries).toBe(0);
  const late = count(12);
  expect(late.deliveries).toBeGreaterThan(5);
  expect(late.maxOut).toBe(1);
  expect(late.regulars).toBeGreaterThan(5);
});

/** A round at level 12 with the phone ringing for a delivery, slot 0 kept for it. */
function ringingRound() {
  const s = createRound(12, baseStats, 3);
  s.nextSpawnIn = 999;
  const d = createDelivery(1, getLevelSpec(12), createRng(2), 1, 0);
  s.call = { slot: 0, customer: d, ringLeft: CALL_RING_SEC };
  return { s, d };
}

test('a delivery starts as a ringing phone: no ticket until it is answered', () => {
  const { s, d } = ringingRound();
  const events = [...tick(s, 1), ...tick(s, 1)];
  expect(events.some((e) => e.type === 'arrive')).toBe(false);
  expect(s.slots[0]).toBeNull();
  expect(d.delivery!.arriveIn).toBe(RIDER_ARRIVE_SEC); // the rider has not set off
  expect(answerCall(s)).toEqual([{ type: 'arrive', slot: 0, customer: d }]);
  expect(s.slots[0]).toBe(d);
  expect(s.call).toBeNull();
  expect(answerCall(s)).toEqual([]);
});

test('a call left ringing hangs up by itself: no order, no fine, nobody lost', () => {
  const { s } = ringingRound();
  s.coins = 50;
  const events: ReturnType<typeof tick> = [];
  for (let t = 0; t < CALL_RING_SEC + 0.2; t += 0.1) events.push(...tick(s, 0.1));
  expect(events).toContainEqual({ type: 'callMissed' });
  expect(s.call).toBeNull();
  expect(s.slots[0]).toBeNull();
  expect(s.coins).toBe(50);
  expect(s.lost).toBe(0);
});

test('while the phone rings, its slot is kept free for the delivery', () => {
  const { s } = ringingRound();
  s.slots[1] = createRegular(5, 'boy', getLevelSpec(12), createRng(1), 1, 0);
  s.slots[2] = createRegular(6, 'grandma', getLevelSpec(12), createRng(1), 1, 0);
  s.nextSpawnIn = 0;
  expect(tick(s, 0.1).some((e) => e.type === 'arrive')).toBe(false);
  expect(s.slots[0]).toBeNull();
});

test('friendship is saved and read back', async () => {
  const { defaultSave, loadSave, SAVE_KEY } = await import('../../src/core/save');
  expect(defaultSave().friends).toEqual({});
  const raw = JSON.stringify({ version: 2, friends: { grandma: 7, nobody: 3 } });
  expect(loadSave({ getItem: (k) => (k === SAVE_KEY ? raw : null) }).friends).toEqual({ grandma: 7 });
});
