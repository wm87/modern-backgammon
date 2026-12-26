import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths allow hosting in a subdirectory such as GitHub Pages.
  base: './',
  server: {
    port: 5173,
    strictPort: true,
    // File events from Windows do not reach Linux containers.
    watch: process.env.VITE_USE_POLLING === 'true' ? { usePolling: true, interval: 300 } : {},
  },
  // Three.js is loaded as a separate chunk after the page itself.
  build: { chunkSizeWarningLimit: 900 },
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: {
      include: ['src/core/**/*.ts'],
      thresholds: { statements: 90, branches: 85, functions: 90, lines: 90 },
    },
  },
});
