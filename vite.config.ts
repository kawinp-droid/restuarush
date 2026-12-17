import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { copyHashed, hashArt } from './scripts/artHash';
import { ART_URL, PICTURE_CACHE } from './src/view/artUrl';

const VERSION: string = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

const BASE = '/restuarush/';
const ART_HASHES = hashArt(fileURLToPath(new URL('./public/assets', import.meta.url)));

export default defineConfig(({ command }) => ({
  base: BASE,
  build: { chunkSizeWarningLimit: 2000 },
  // shown on the start screen so a phone can tell which version it is running; bump package.json on each release
  // pictures are named by content in a build (src/view/artUrl.ts); the dev server has the plain files only
  define: { __VERSION__: JSON.stringify(VERSION), __ART_HASHES__: JSON.stringify(command === 'build' ? ART_HASHES : {}) },
  plugins: [
    // the live site's current version, read by the game to tell an old copy to update (src/net/versionGate.ts)
    {
      name: 'version-json',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: VERSION }) });
      },
    },
    {
      name: 'hashed-art',
      apply: 'build',
      writeBundle(options) {
        copyHashed(`${options.dir}/assets`, ART_HASHES);
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icons/apple-touch-icon.png', 'icons/icon.svg'],
      manifest: {
        name: 'Restuarush',
        short_name: 'Restuarush',
        description: 'เกมทำอาหารแข่งกับเวลา',
        lang: 'th',
        start_url: BASE,
        scope: BASE,
        // 'fullscreen' here left the installed Android app black; the game asks for full screen on tap instead
        display: 'standalone',
        orientation: 'landscape',
        background_color: '#120e24',
        theme_color: '#1a1430',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Only the game's code, fonts and icons are fetched before a new version takes over. With all
        // ~200 pictures in here too (8.5 MB) the download could fail on a phone, and one failed file
        // leaves the old version running for good (v0.2.9 stuck on the update wall).
        globPatterns: ['**/*.{js,css,html,woff2}', 'icons/*.{png,svg}'],
        // the game's code is one file, past the tool's 2 MiB default since the isekai bosses; left
        // out of here the game would not open offline, so the build refuses to go on
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // pictures are kept as the game loads them, so play still works offline after one launch.
        // Their names carry their content's hash (src/view/artUrl.ts), so a kept one is never out of
        // date and stays across updates; the game drops the ones it stopped using (versionGate.ts)
        runtimeCaching: [{
          urlPattern: ART_URL,
          handler: 'CacheFirst',
          options: { cacheName: PICTURE_CACHE, cacheableResponse: { statuses: [200] } },
        }],
        // songs are played as streams (range requests) and are left to the browser's own cache
        // Only Vite's own hashed bundles (index-DeGt5k7C.js) may skip the revision check. The default
        // trusted everything under assets/, so redrawn art there (same file name) never reached
        // phones that had installed the game.
        dontCacheBustURLsMatching: /-[\w-]{8}\.(js|css)$/,
      },
    }),
  ],
}));
