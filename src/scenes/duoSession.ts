import { randomChefCfg } from '../core/chef';
import { DuoSession } from '../core/duo/session';
import { QUALIFY } from '../core/duo/config';
import type { DuoRound, Seat } from '../core/duo/menu';
import { applyGuestWin, startDuoRun, withRun, type DuoRun } from '../core/duo/progress';
import type { DuoLink } from '../core/duo/protocol';
import { AI_TEAMS } from '../core/duo/tournament';
import { t } from '../i18n';
import { getSave, updateSave } from '../saveStore';

/** A bot partner plays like an average player (tests/core/duo/balance). */
export const DUO_BOT_SPEED = 1.2;

/** What travels between the duo screens. */
export interface DuoCarry { session: DuoSession; link: DuoLink | null; code?: string; test?: boolean }

/** A new duo session for this phone; the host picks up a saved run of the same kind (solo or online). */
export function newDuoSession(link: DuoLink | null, seat: Seat, testRound?: DuoRound): DuoSession {
  const save = getSave();
  const solo = link === null;
  // playing with a friend clears any half-finished bot run: the saved solo game is dropped
  if (!solo) updateSave((s) => ({ ...s, duo: { ...s.duo, soloRun: null } }));
  const saved = (solo ? save.duo.soloRun : save.duo.run) ?? undefined;
  const test = testRound !== undefined;
  const session = new DuoSession({
    seat,
    link,
    profile: { name: save.shopName ?? t('duo.us'), avatar: save.avatar, chef: save.chef },
    version: __VERSION__,
    botSpeed: DUO_BOT_SPEED,
    run: test ? testRun(testRound, solo) : saved,
    save: save.duo,
    // a test-link run is never saved
    onRun: test ? undefined : (run) => updateSave((s) => ({ ...s, duo: withRun(s.duo, solo, run) })),
  });
  // solo: the bot partner is a random All Star look (never the player's own twin), fixed for the session
  if (solo) session.partner = { ...session.partner, chef: randomChefCfg(undefined, save.chef) };
  return session;
}

/** `?duo=bot&round=N`: a run starting at round N with the strongest AI teams left. */
function testRun(round: DuoRound, solo: boolean): DuoRun {
  const run = startDuoRun(Math.floor(Math.random() * 1e9), solo);
  if (round === 1) return run;
  const left = QUALIFY[(round - 1) as DuoRound] - 1;
  return { ...run, round, aiAlive: AI_TEAMS.slice(-left).map((a) => a.id) };
}

/** Keep a finished round on this phone: the host's run and prize, or the guest's share of a title. Returns the coins paid. */
export function keepDuoRound(c: DuoCarry): number {
  if (c.test) return 0;
  const sess = c.session;
  if (sess.isHost) {
    updateSave((s) => ({ ...s, duo: sess.duoSave, coins: s.coins + sess.prize, syncPending: true }));
    return sess.prize;
  }
  if (sess.phase !== 'champion') return 0;
  const r = applyGuestWin(getSave().duo, false);
  updateSave((s) => ({ ...s, duo: r.save, coins: s.coins + r.prize, syncPending: true }));
  return r.prize;
}
