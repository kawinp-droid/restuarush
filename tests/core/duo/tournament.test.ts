import { describe, expect, it } from 'vitest';
import { createRng } from '../../../src/core/rng';
import { AI_TEAMS, aiRoundScore, aiSurvivors, qualifies, standings } from '../../../src/core/duo/tournament';

const ai = (...scores: number[]) => scores.map((score, i) => ({ id: `t${i}`, score }));

describe('duo tournament', () => {
  it('has 4 AI teams with two pictures each', () => {
    expect(AI_TEAMS).toHaveLength(4);
    for (const t of AI_TEAMS) expect(t.artA && t.artB && t.artA !== t.artB).toBeTruthy();
  });

  it('round 1 takes 3 of 5', () => {
    expect(qualifies(1, standings(500, ai(900, 800, 100, 50)))).toBe(true);
    expect(qualifies(1, standings(500, ai(900, 800, 700, 50)))).toBe(false);
  });

  it('round 2 cuts at 2nd and round 3 needs 1st', () => {
    expect(qualifies(2, standings(500, ai(900, 100)))).toBe(true);
    expect(qualifies(2, standings(500, ai(900, 800)))).toBe(false);
    expect(qualifies(3, standings(500, ai(400)))).toBe(true);
    expect(qualifies(3, standings(500, ai(600)))).toBe(false);
  });

  it('gives a tie to the player', () => {
    const t = standings(500, ai(500, 500, 500, 500));
    expect(t[0].me).toBe(true);
    expect(qualifies(3, standings(500, ai(500)))).toBe(true);
  });

  it('fills the other qualifying places with AI teams', () => {
    expect(aiSurvivors(1, standings(500, ai(900, 800, 100, 50)))).toEqual(['t0', 't1']);
    expect(aiSurvivors(1, standings(500, ai(900, 800, 700, 50)))).toEqual(['t0', 't1', 't2']);
  });

  it('scores an AI team the same for the same seed', () => {
    expect(aiRoundScore(AI_TEAMS[0], 2, createRng(9))).toBe(aiRoundScore(AI_TEAMS[0], 2, createRng(9)));
  });
});
