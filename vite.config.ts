import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  preview: { port: 4184, strictPort: true },
  build: { target: 'es2020', chunkSizeWarningLimit: 400 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,woff,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: 'नाडी — प्रेसर, सुगर र औषधि डायरी',
        short_name: 'नाडी',
        description: 'हजुरआमाको प्रेसर, सुगर र औषधिको डायरी',
        lang: 'ne',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#FBF6EC',
        theme_color: '#7A1F1F',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
} as any);
