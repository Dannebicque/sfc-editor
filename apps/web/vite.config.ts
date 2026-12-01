import { resolve } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { DOC_PAGES } from './docs-site/manifest.ts';
import { landingPlugin } from './landing/plugin.ts';

// Pages : la landing (fr à /, en à /en/), la documentation (à /docs/) et l'éditeur (à /app/).
// Développement avec comptes : `VITE_ACCOUNTS=1 pnpm dev` + serveur sur 8787 (voir apps/server/README.md).
// L'éditeur et l'API partagent ainsi la même origine, donc les cookies de session fonctionnent sans CORS.
const api = process.env.API_TARGET ?? 'http://127.0.0.1:8787';
const docs = Object.fromEntries(DOC_PAGES.map((p) => ['docs-' + (p.slug || 'index'), resolve(import.meta.dirname, 'docs', p.slug, 'index.html')]));
export default defineConfig({
  plugins: [vue(), landingPlugin()],
  base: './',
  build: {
    target: 'es2022',
    rollupOptions: { input: { landing: resolve(import.meta.dirname, 'index.html'), landingEn: resolve(import.meta.dirname, 'en/index.html'), legal: resolve(import.meta.dirname, 'legal/index.html'), legalEn: resolve(import.meta.dirname, 'en/legal/index.html'), app: resolve(import.meta.dirname, 'app/index.html'), ...docs } },
  },
  server: { proxy: { '/api': { target: api }, '/ws': { target: api, ws: true } } },
});
