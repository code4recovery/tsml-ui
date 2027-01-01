/// <reference types="vitest/config" />

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js';

// built first by vite.map.config.ts
const appMapVersion = createHash('sha256')
  .update(readFileSync('public/app-map.js'))
  .digest('hex')
  .slice(0, 8);

export default defineConfig({
  define: { __APP_MAP_VERSION__: JSON.stringify(appMapVersion) },
  plugins: [
    react({
      jsxImportSource: '@emotion/react',
    }),
    cssInjectedByJsPlugin(),
  ],
  publicDir: false, // Disable public folder copying to avoid conflicts
  build: {
    minify: 'terser',
    outDir: 'public',
    chunkSizeWarningLimit: 700,
    emptyOutDir: false, // Don't clear public dir (contains HTML files)
    cssCodeSplit: false,
    rolldownOptions: {
      input: 'src/app.tsx',
      output: {
        entryFileNames: 'app.js',
        codeSplitting: false, // Single file output
        format: 'iife', // Use IIFE to isolate from globals
        name: 'TsmlUI', // Name for the IIFE
      },
      checks: {
        // Removes warning that builds take long :) https://rolldown.rs/options/checks#plugintimings
        pluginTimings: false,
        // react-router's unused framework-mode dynamic imports pull in vite's preload helper,
        // whose `import.meta` is harmlessly replaced with `{}` in the IIFE output
        emptyImportMeta: false,
      },
    },
  },
  test: {
    include: ['tests/unit/**/*.spec.{ts,tsx}'],
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'https://test.com' } },
    pool: 'vmThreads', // create jsdom once per worker instead of once per file
    environmentOptions: { jsdom: { url: 'https://test.com' } },
    pool: 'vmThreads', // create jsdom once per worker instead of once per file
    setupFiles: ['./tests/unit/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      include: ['src/**/*.(j|t)s*'],
      exclude: ['src/(types|i18n)/*', '**/__snapshots__/*', 'src/**/index.ts'],
    },
  },
});
