import { describe, expect, it } from 'vitest';
import { QUALIFY } from '../../../src/core/duo/config';
import type { DuoRound } from '../../../src/core/duo/menu';
import { createRng } from '../../../src/core/rng';
import { AI_TEAMS, aiRoundScore, aiSurvivors, qualifies, standings } from '../../../src/core/duo/tournament';
import { playDuoRound } from './duoSim';

const SEEDS = 40;

/** Round 1 qualify rate, and the final's win rate against the AI team that the two earlier rounds leave. */
function rates(speed: number): { r1: number; final: number; idle: number[] } {
  let r1 = 0;
  let wins = 0;
  const idle = [0, 0, 0];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const rng = createRng(seed * 7919);
    let alive = AI_TEAMS.map((t) => t.id);
    for (const round of [1, 2, 3] as DuoRound[]) {
      const me = playDuoRound(round, seed * 31 + round, speed, speed);
      idle[round - 1] += me.aIdle / SEEDS;
      const table = standings(me.score, alive.map((id) => ({ id, score: aiRoundScore(AI_TEAMS.find((t) => t.id === id)!, round, rng) })));
      const ok = qualifies(round, table);
      if (round === 1 && ok) r1++;
      if (round === 3 && ok) wins++;
      // Carry on as if this round was won (a loss replays it): the AI teams placed above the cut go through.
      alive = aiSurvivors(round, table).slice(0, QUALIFY[round] - 1);
    }
  }
  return { r1: r1 / SEEDS, final: wins / SEEDS, idle };
}

describe('duo balance', () => {
  it('fits the target rates', () => {
    const avg = rates(1.2);
    const relaxed = rates(1.0);
    const strong = rates(1.5);
    console.log('duo balance', JSON.stringify({ avg, relaxed, strong }));
    expect(avg.r1).toBeGreaterThanOrEqual(0.7);
    expect(relaxed.r1).toBeGreaterThanOrEqual(0.4);
    expect(strong.final).toBeGreaterThanOrEqual(0.6);
    expect(avg.final).toBeGreaterThanOrEqual(0.25);
    expect(avg.final).toBeLessThanOrEqual(0.6);
  }, 60_000);
});
