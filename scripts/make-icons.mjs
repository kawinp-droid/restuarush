// Renders the app icon to the PNG sizes iOS and the web manifest need: the AI artwork in
// art-src/ when it is there, public/icons/icon.svg otherwise.
// Run: node scripts/make-icons.mjs
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

const path = (rel) => new URL(rel, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const out = (name) => path(`../public/icons/${name}`);
const art = path('../art-src/8ec5887a-image.jpg');
const svg = existsSync(art) ? null : await readFile(path('../public/icons/icon.svg'));

for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  const input = svg ? sharp(svg, { density: 300 }) : sharp(art);
  await input.resize(size, size, { kernel: 'lanczos3' }).flatten({ background: '#1a1430' }).png().toFile(out(name));
  console.log('wrote', name);
}
