import { defineConfig } from 'vite';
// @ts-ignore: a plain script
import { offline } from './tools/offline.mjs';
// relative paths, so the game can sit in any folder of the site
export default defineConfig({ base: './', plugins: [offline()], build: { target: 'es2022', chunkSizeWarningLimit: 1200 } });
