import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const sql = (f: string) => readFileSync(`supabase/${f}`, 'utf8');

// branch stars add to a shop's stars but not to best_level, so the old 3-per-main-level cap
// would make the server refuse every upload of a player with full main stars and a branch star
test('the ranking table no longer caps stars at 3 per main level', () => {
  expect(sql('schema.sql')).not.toMatch(/stars\s*<=\s*3\s*\*\s*best_level/);
  expect(sql('v060.sql')).toMatch(/drop constraint if exists stars_fit_levels/);
});
