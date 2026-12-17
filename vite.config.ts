import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const VERSION: string = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

const BASE = '/restuarush/';

export default defineConfig({
  base: BASE,
  build: { chunkSizeWarningLimit: 2000 },
  // shown on the start screen so a phone can tell which version it is running; bump package.json on each release
  define: { __VERSION__: JSON.stringify(VERSION) },
  plugins: [
    // the live site's current version, read by the game to tell an old copy to update (src/net/versionGate.ts)
    {
      name: 'version-json',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: VERSION }) });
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
        // pictures are kept as the game loads them, so play still works offline after one launch;
        // the cache is named per version: redrawn pictures keep their file names, so a shared
        // cache would serve the old art after an update (StaleWhileRevalidate only refreshes it
        // in the background) — a fresh cache name makes the new version fetch fresh art at once
        runtimeCaching: [{
          urlPattern: /\/assets\/[^/?]+\.(?:webp|png|svg)$/,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: `art-${VERSION}`, cacheableResponse: { statuses: [200] } },
        }],
        // songs are played as streams (range requests) and are left to the browser's own cache
        // Only Vite's own hashed bundles (index-DeGt5k7C.js) may skip the revision check. The default
        // trusted everything under assets/, so redrawn art there (same file name) never reached
        // phones that had installed the game.
        dontCacheBustURLsMatching: /-[\w-]{8}\.(js|css)$/,
      },
    }),
  ],
});
