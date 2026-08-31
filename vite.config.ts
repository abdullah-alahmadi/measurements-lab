import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Two build modes:
//  - default: code-split build for GitHub Pages (dist/)
//  - offline: everything inlined into one index.html so it runs from file://
//    on lab PCs (Chrome/Edge block *external* module scripts on file://)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'offline' ? [viteSingleFile()] : [])],
  build: {
    target: 'es2018',
    outDir: mode === 'offline' ? 'dist-offline' : 'dist',
  },
}));
