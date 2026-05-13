import { defineConfig } from 'vite';
// GitHub Pages serves project sites at /<repo-name>/, so use base only when building for prod.
// Use Vite's command callback to avoid pulling in @types/node just for process.env.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/orgflow/' : '/',
  build: { outDir: 'dist', sourcemap: false },
}));
