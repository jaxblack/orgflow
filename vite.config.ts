import { defineConfig } from 'vite';
// GitHub Pages serves project sites at /<repo-name>/, so use base only when building for prod.
export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? '/orgflow/' : '/',
  build: { outDir: 'dist', sourcemap: false },
});
