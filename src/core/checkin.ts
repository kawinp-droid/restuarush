/**
 * Daily check-in: open the game each day for a reward that grows over a week. Missing a day starts
 * the week again; after day 7 it starts over too.
 */
export const CHECKIN_REWARDS = [50, 80, 120, 160, 220, 300, 500] as const;

/** `last`: the day (YYYY-MM-DD) last claimed; `streak`: days in a row up to then (1-7). */
export interface CheckinState { last: string | null; streak: number }

export const defaultCheckin = (): CheckinState => ({ last: null, streak: 0 });

/** The day before `day`, as YYYY-MM-DD. */
function dayBefore(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - 1));
  return dt.toISOString().slice(0, 10);
}

/** Whether today's reward is still there, and which day of the week it is (1-7). */
export function checkinStatus(c: CheckinState, today: string): { canClaim: boolean; day: number } {
  if (c.last === today) return { canClaim: false, day: c.streak };
  const goesOn = c.last === dayBefore(today) && c.streak < CHECKIN_REWARDS.length;
  return { canClaim: true, day: goesOn ? c.streak + 1 : 1 };
}

/** Claim today's reward. Null when already claimed today. */
export function claimCheckin<T extends { coins: number; checkin: CheckinState }>(save: T, today: string): T | null {
  const st = checkinStatus(save.checkin, today);
  if (!st.canClaim) return null;
  return { ...save, coins: save.coins + CHECKIN_REWARDS[st.day - 1], checkin: { last: today, streak: st.day } };
}

export function parseCheckin(raw: unknown): CheckinState {
  if (typeof raw !== 'object' || raw === null) return defaultCheckin();
  const r = raw as { last?: unknown; streak?: unknown };
  const last = typeof r.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.last) ? r.last : null;
  const streak = typeof r.streak === 'number' && Number.isInteger(r.streak) ? Math.max(0, Math.min(CHECKIN_REWARDS.length, r.streak)) : 0;
  return last ? { last, streak } : defaultCheckin();
}
