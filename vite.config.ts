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
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff,woff2,mp3}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // Only Vite's own hashed bundles (index-DeGt5k7C.js) may skip the revision check. The default
        // trusted everything under assets/, so redrawn art there (same file name) never reached
        // phones that had installed the game.
        dontCacheBustURLsMatching: /-[\w-]{8}\.(js|css)$/,
      },
    }),
  ],
});
