import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Content hash of every picture in `dir`, by file name. */
export function hashArt(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of readdirSync(dir).sort()) {
    if (!/\.(webp|png|svg)$/.test(f)) continue;
    out[f] = createHash('sha256').update(readFileSync(join(dir, f))).digest('hex').slice(0, 8);
  }
  return out;
}

/** burger.webp + 0a1b2c3d -> burger.0a1b2c3d.webp */
export function hashedName(file: string, hash: string): string {
  const dot = file.lastIndexOf('.');
  return `${file.slice(0, dot)}.${hash}${file.slice(dot)}`;
}

/**
 * Put a copy of each picture under its hashed name. The plain names stay too: a phone still running
 * a version from before the hashes (v0.11.1 and older) asks for those until it has updated.
 */
export function copyHashed(dir: string, hashes: Record<string, string>): void {
  for (const [f, h] of Object.entries(hashes)) copyFileSync(join(dir, f), join(dir, hashedName(f, h)));
}
