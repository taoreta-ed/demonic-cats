/// <reference types="vitest/config" />
import { themeScript } from '@misty-ds/tokens/theme'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** Pone el tema en <html> antes del primer pintado, para que no parpadee al cargar. */
const mistyTheme: Plugin = {
  name: 'misty-theme',
  transformIndexHtml: () => [{ tag: 'script', children: themeScript(), injectTo: 'head' }],
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    svelte(),
    mistyTheme,
    // `pnpm dev:https` sirve con un certificado local para probar la cámara desde el teléfono.
    mode === 'https' && basicSsl(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Demonic Cats',
        short_name: 'DemonCats',
        description: 'Fotografía gatos y complétalos en tu pokédex felina.',
        lang: 'es',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0f0a1e',
        theme_color: '#0f0a1e',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // De las fuentes, solo Figtree latina: Misty trae también otros alfabetos y JetBrains Mono.
        globPatterns: ['**/*.{js,css,html,svg,png,webp}', '**/figtree-latin-wght-*.woff2'],
        // El wasm (~14 MB) y el modelo se cachean al primer uso, no en la instalación.
        globIgnores: ['mediapipe/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/mediapipe/'),
            handler: 'CacheFirst',
            options: { cacheName: 'mediapipe-wasm', expiration: { maxEntries: 4 } },
          },
          {
            urlPattern: ({ url }) => url.hostname === 'storage.googleapis.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'ml-models',
              expiration: { maxEntries: 4 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
  },
}))
