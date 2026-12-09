// Prints how often a human-speed bot clears each contest round: npx vite-node scripts/contestSim.ts
import { playRoundLikeAHuman } from '../tests/core/contest/contestHuman';

const SEEDS = 40;
for (const speed of [1.2, 1.5]) {
  const cells: string[] = [];
  for (let round = 1; round <= 5; round++) {
    let ok = 0;
    const times: number[] = [];
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = playRoundLikeAHuman(round, seed, speed);
      if (r.cleared) ok++;
      times.push(...r.elapsed);
    }
    const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
    cells.push(`r${round} ${Math.round((100 * ok) / SEEDS)}% ~${Math.round(avg)}s`);
  }
  console.log(`speed ${speed}: ${cells.join(' | ')}`);
}
