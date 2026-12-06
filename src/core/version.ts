/** "1.2.3" as numbers; null when it is not three whole numbers. */
function parts(v: string): number[] | null {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v.trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/**
 * Must this copy of the game update before playing? Only when it is older than the version set in
 * Supabase: a missing or broken value never locks anyone out.
 */
export function isOutdated(local: string, required: string | null): boolean {
  const a = parts(local);
  const b = required ? parts(required) : null;
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}
