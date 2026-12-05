import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const BASE = '/restuarush/';

export default defineConfig({
  base: BASE,
  build: { chunkSizeWarningLimit: 2000 },
  // shown on the start screen so a phone can tell which version it is running
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(5, 16).replace('T', ' ')) },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icons/apple-touch-icon.png', 'icons/icon.svg'],
      manifest: {
        name: 'Restuarush',
        short_name: 'Restuarush',
        description: 'ร้านเบอร์เกอร์แข่งกับเวลา',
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
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
});
