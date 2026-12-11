import { castKey } from '../contest/cast';
import type { Rng } from '../rng';
import { QUALIFY } from './config';
import type { DuoRound } from './menu';

/** An AI pair in the knockout. Its pictures reuse the contest cast (normal teammates and the All Star ones). */
export interface AiTeam { id: string; nameKey: string; artA: string; artB: string; skill: number }

export const AI_TEAMS: readonly AiTeam[] = [
  { id: 'ai1', nameKey: 'duo.team.ai1', artA: 'tm1', artB: 'tm2', skill: 0.7 },
  { id: 'ai2', nameKey: 'duo.team.ai2', artA: 'tm3', artB: 'tm4', skill: 0.78 },
  { id: 'ai3', nameKey: 'duo.team.ai3', artA: castKey('allStar', 'tm1'), artB: castKey('allStar', 'tm2'), skill: 0.96 },
  { id: 'ai4', nameKey: 'duo.team.ai4', artA: castKey('allStar', 'tm3'), artB: castKey('allStar', 'tm4'), skill: 1.055 },
];

/** What a skill-1 team scores in each round: the duo sim's two average (1.2) bots. */
const BASE: Record<DuoRound, number> = { 1: 1000, 2: 910, 3: 865 };
/** How far one round's score swings around a team's level, either way. */
const SWING = 0.1;

export function aiRoundScore(team: AiTeam, round: DuoRound, rng: Rng): number {
  return Math.round(BASE[round] * team.skill * (1 + SWING * (2 * rng() - 1)));
}

export interface Standing { id: string; score: number; me: boolean }

/** The round's table, best first. On a tie the player ranks above the AI team. */
export function standings(myScore: number, ai: { id: string; score: number }[]): Standing[] {
  const rows: Standing[] = [{ id: 'me', score: myScore, me: true }, ...ai.map((a) => ({ ...a, me: false }))];
  return rows.sort((a, b) => b.score - a.score || Number(b.me) - Number(a.me));
}

export const qualifies = (round: DuoRound, table: Standing[]): boolean => table.findIndex((r) => r.me) < QUALIFY[round];

/** The AI teams that take the round's other qualifying places. */
export const aiSurvivors = (round: DuoRound, table: Standing[]): string[] =>
  table.filter((r) => !r.me).slice(0, qualifies(round, table) ? QUALIFY[round] - 1 : QUALIFY[round]).map((r) => r.id);

/**
 * The HUD's "เป้า": the average score of the AI team holding the last qualifying place, scaled by the
 * share of the round played so far. 0 when there are fewer AI teams than places.
 */
export function targetScore(round: DuoRound, aiAlive: readonly string[], played: number): number {
  const avg = AI_TEAMS.filter((t) => aiAlive.includes(t.id)).map((t) => BASE[round] * t.skill).sort((a, b) => b - a);
  const at = avg[QUALIFY[round] - 1];
  return at === undefined ? 0 : Math.round(at * Math.max(0, Math.min(1, played)));
}
