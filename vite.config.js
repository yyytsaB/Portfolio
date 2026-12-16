import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // three.js (~518 kB, ~130 kB gzipped) is the only chunk past Vite's 500 kB default. It is
    // already split out and loaded on demand (after the load event, and only with WebGL), and
    // its WebGLRenderer pulls in most of the library, so named imports don't shrink it.
    // The limit sits just above it so any new oversized chunk still warns.
    chunkSizeWarningLimit: 560,
  },
});
