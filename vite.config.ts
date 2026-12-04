/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const THEME_COLOR = '#0b1120';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // El registro se hace a mano en src/main.tsx (sólo en producción y en contexto seguro).
      injectRegister: false,
      filename: 'sw.js',
      manifestFilename: 'manifest.webmanifest',
      // Los íconos ya entran por `globPatterns`; así el precache no repite entradas.
      includeManifestIcons: false,
      manifest: {
        id: './',
        name: 'Operación Espectro — FIE',
        short_name: 'Operación Espectro',
        description:
          'Laboratorio visual y simulador de examen oral para Sistemas de Comunicaciones Inalámbricas (FIE, 5.º año). Funciona sin conexión.',
        lang: 'es-AR',
        dir: 'ltr',
        theme_color: THEME_COLOR,
        background_color: THEME_COLOR,
        display: 'standalone',
        orientation: 'any',
        start_url: './',
        scope: './',
        categories: ['education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        // Precachea todo, incluidas las figuras del curso y las fuentes de KaTeX: 100 % offline.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,ttf}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  preview: {
    // `tailscale serve` reenvía con Host <equipo>.<tailnet>.ts.net; Vite bloquea hosts desconocidos por defecto.
    allowedHosts: ['.ts.net'],
  },
  build: {
    rolldownOptions: {
      output: {
        // Separa las dependencias pesadas en chunks cacheables independientes
        codeSplitting: {
          groups: [
            { name: 'katex', test: /node_modules[\\/]katex/ },
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'icons', test: /node_modules[\\/]lucide-react/ },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
});
