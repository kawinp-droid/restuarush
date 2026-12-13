import { client, rankingEnabled, userId, withTimeout } from './ranking';

export interface DuoChampionRow { team_name: string; p1_name: string; p1_avatar: string | null; p2_name: string; p2_avatar: string | null; with_bot: boolean; total_score: number }
export type DuoBoardRow = Pick<DuoChampionRow, 'team_name' | 'p1_avatar' | 'p2_avatar' | 'total_score' | 'with_bot'>;

/** The host posts a champion run once (supabase/v080.sql: insert-only). Bot-partner runs are never ranked. */
export async function postDuoChampion(row: DuoChampionRow): Promise<boolean> {
  if (row.with_bot) return false;
  if (!rankingEnabled()) return false;
  try {
    const sb = await client();
    await userId(sb);
    const { error } = await withTimeout(sb.from('duo_leaderboard').insert(row));
    return !error;
  } catch {
    return false;
  }
}

/** The top 50 duo champion runs, best total first ([] when offline or unreachable). Bot runs are excluded. */
export async function fetchDuoBoard(): Promise<DuoBoardRow[]> {
  if (!rankingEnabled()) return [];
  try {
    const sb = await client();
    const { data, error } = await withTimeout(
      sb.from('duo_leaderboard').select('team_name,p1_avatar,p2_avatar,total_score,with_bot').eq('with_bot', false).order('total_score', { ascending: false }).limit(50),
    );
    return error || !data ? [] : (data as DuoBoardRow[]);
  } catch {
    return [];
  }
}
