import { defineConfig } from 'vite';

// The production build is published from the repository's /docs directory
// to GitHub Pages, where this project lives under /lng-cryo-atlas/ rather
// than at the domain root. A relative base keeps every asset portable.
export default defineConfig({
  base: './',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
  },
});
