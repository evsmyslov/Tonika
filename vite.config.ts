import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,svg,png,webp}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
      manifest: {
        name: 'Tonika — гитарный тюнер',
        short_name: 'Tonika',
        lang: 'ru',
        theme_color: '#101012',
        background_color: '#101012',
        display: 'standalone',
        start_url: './',
        icons: [192, 512].map((n) => ({
          src: 'icon-' + n + '.png',
          sizes: n + 'x' + n,
          type: 'image/png',
        })),
      },
    }),
  ],
})
