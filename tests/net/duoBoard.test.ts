import { describe, expect, it } from 'vitest';
import { postDuoChampion } from '../../src/net/duoBoard';

describe('duo board posting', () => {
  it('never posts a run finished with the bot partner', async () => {
    await expect(postDuoChampion({
      team_name: 'ร้านเรา + บอทคู่หู', p1_name: 'ร้านเรา', p1_avatar: null,
      p2_name: 'บอทคู่หู', p2_avatar: null, with_bot: true, total_score: 999,
    })).resolves.toBe(false);
  });
});
