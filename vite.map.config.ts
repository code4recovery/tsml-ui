import { defineConfig } from 'vite';

/**
 * Builds public/app-map.js, which app.js loads the first time it shows a vector
 * map. It's a classic script with MapLibre's worker embedded as text, so sites
 * can load it from another origin that doesn't send CORS headers.
 */
export default defineConfig({
  publicDir: false,
  build: {
    chunkSizeWarningLimit: 1700,
    emptyOutDir: false,
    minify: 'terser',
    outDir: 'public',
    rolldownOptions: {
      checks: {
        // MapLibre only reads `import.meta.url` to find its worker, which we supply
        emptyImportMeta: false,
        pluginTimings: false,
      },
      external: ['leaflet'],
      input: 'src/vector-map.ts',
      output: {
        codeSplitting: false,
        entryFileNames: 'app-map.js',
        exports: 'named',
        format: 'iife',
        globals: { leaflet: 'TsmlUILeaflet' }, // shared by app.js
        name: 'TsmlUIMap',
        postBanner:
          '/*! Includes MapLibre GL JS (BSD-3-Clause), https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt */',
      },
      preserveEntrySignatures: 'strict',
    },
  },
});
