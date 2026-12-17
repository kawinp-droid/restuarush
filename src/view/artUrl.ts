/**
 * Where a picture downloads from. A build names each picture by its content (vite.config.ts), so a
 * phone keeps a picture across updates and downloads only the ones that were redrawn. The hash is in
 * the file name, not a `?v=` query: GitHub Pages ignores queries, and could answer a new one with
 * the old picture, which the phone would then keep for good.
 */
const HASHES: Record<string, string> = typeof __ART_HASHES__ === 'undefined' ? {} : __ART_HASHES__;

/** The phone's picture cache. Not "art-…": versions up to 0.11.1 delete every cache with "art" in its name. */
export const PICTURE_CACHE = 'pictures';

/** Pictures the service worker keeps for good (their content never changes under one address). */
export const ART_URL = /\/assets\/[^/?]+\.[\da-f]{8}\.(?:webp|png|svg)$/;

export function urlOf(key: string, ext: 'webp' | 'svg', hashes: Record<string, string>): string {
  const h = hashes[`${key}.${ext}`];
  return h ? `assets/${key}.${h}.${ext}` : `assets/${key}.${ext}`;
}

export function artUrl(key: string, ext: 'webp' | 'svg' = 'webp'): string {
  return urlOf(key, ext, HASHES);
}

/** The kept pictures this version does not use (redrawn or removed since). */
export function staleArt(urls: readonly string[], hashes: Record<string, string> = HASHES): string[] {
  const files = Object.entries(hashes);
  if (files.length === 0) return [];
  const used = new Set(files.map(([f, h]) => f.replace(/\.(\w+)$/, `.${h}.$1`)));
  return urls.filter((u) => !used.has(u.slice(u.lastIndexOf('/') + 1)));
}
