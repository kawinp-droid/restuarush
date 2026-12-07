import { expect, test } from 'vitest';
import { CHECKIN_REWARDS, checkinStatus, claimCheckin } from '../../src/core/checkin';
import { defaultSave, loadSave } from '../../src/core/save';

test('seven days of rewards, growing, the last one big', () => {
  expect(CHECKIN_REWARDS).toEqual([50, 80, 120, 160, 220, 300, 500]);
});

test('a fresh save starts on day 1 and can claim', () => {
  expect(checkinStatus({ last: null, streak: 0 }, '2026-12-07')).toEqual({ canClaim: true, day: 1 });
});

test('claiming pays the day and the next day moves on', () => {
  const s = claimCheckin({ ...defaultSave(), coins: 10 }, '2026-12-07')!;
  expect(s.coins).toBe(60);
  expect(checkinStatus(s.checkin, '2026-12-07')).toEqual({ canClaim: false, day: 1 });
  expect(checkinStatus(s.checkin, '2026-12-08')).toEqual({ canClaim: true, day: 2 });
  expect(claimCheckin(s, '2026-12-07')).toBeNull(); // once a day
  const s2 = claimCheckin(s, '2026-12-08')!;
  expect(s2.coins).toBe(60 + 80);
});

test('a missed day starts again at day 1; across a month end counts as next day', () => {
  expect(checkinStatus({ last: '2026-12-05', streak: 3 }, '2026-12-07')).toEqual({ canClaim: true, day: 1 });
  expect(checkinStatus({ last: '2026-11-30', streak: 1 }, '2026-12-01').day).toBe(2);
  expect(checkinStatus({ last: '2026-12-31', streak: 1 }, '2027-01-01').day).toBe(2);
});

test('after day 7 the week starts over', () => {
  expect(checkinStatus({ last: '2026-12-06', streak: 7 }, '2026-12-07').day).toBe(1);
  const s = claimCheckin({ ...defaultSave(), checkin: { last: '2026-12-06', streak: 6 } }, '2026-12-07')!;
  expect(s.coins).toBe(500);
  expect(s.checkin.streak).toBe(7);
});

test('old saves have not checked in', () => {
  expect(loadSave({ getItem: () => JSON.stringify({ version: 2, coins: 5 }) }).checkin).toEqual({ last: null, streak: 0 });
  expect(loadSave({ getItem: () => JSON.stringify({ version: 2, checkin: { last: '2026-12-01', streak: 3 } }) }).checkin).toEqual({ last: '2026-12-01', streak: 3 });
});
