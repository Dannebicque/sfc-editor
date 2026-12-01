import { relative, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';
import { renderHead, renderLanding } from './render.ts';
import { renderLegal, renderLegalHead } from './legal.ts';
import { DOC_PAGES, docPath } from '../docs-site/manifest.ts';
import { renderDocHead, renderDocPage } from '../docs-site/render.ts';
import { buildSearchIndex } from '../docs-site/search-index.ts';

/** Adresse publique de l'instance (VITE_SITE_URL, sans barre finale) : sans elle, pas de canonical ni de sitemap. */
const site = (process.env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '');

/** Index de recherche de la documentation, importé par `docs-site/docs.ts`. */
const SEARCH_ID = 'virtual:docs-search-index';
const SEARCH_RESOLVED = '\0' + SEARCH_ID;

/**
 * Génère les pages statiques, en développement comme en build : la landing (/ en français, /en/ en anglais) à partir de `content.ts`,
 * les informations légales, et la documentation (/docs/) à partir du Markdown de `docs-site/fr/`.
 */
export function landingPlugin(): Plugin {
  let root = '';
  return {
    name: 'sfc-landing',
    configResolved(config) { root = config.root; },
    resolveId(id) { return id === SEARCH_ID ? SEARCH_RESOLVED : undefined; },
    load(id) { return id === SEARCH_RESOLVED ? `export default ${JSON.stringify(buildSearchIndex())};` : undefined; },
    // Le Markdown n'est pas un module : on recharge la page quand il change.
    configureServer(server) {
      server.watcher.add(resolve(server.config.root, 'docs-site/fr'));
      server.watcher.on('change', (file) => {
        if (!file.endsWith('.md')) return;
        const graph = server.environments.client.moduleGraph;
        const index = graph.getModuleById(SEARCH_RESOLVED);
        if (index) graph.invalidateModule(index);
        server.ws.send({ type: 'full-reload' });
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        // Chemin relatif à la racine Vite : le dossier d'installation peut lui-même contenir « /app/ » (image Docker).
        const page = '/' + relative(root, ctx.filename).split(sep).join('/');
        if (!page.endsWith('index.html') || page.startsWith('/app/')) return html;
        const lang = page.startsWith('/en/') ? 'en' : 'fr';
        const doc = /^\/docs\/(?:([a-z0-9-]+)\/)?index\.html$/.exec(page);
        if (doc) return html.replace('<!--head-->', renderDocHead(doc[1] ?? '', /^https?:\/\//.test(site) ? site : '')).replace('<!--doc-->', () => renderDocPage(doc[1] ?? ''));
        if (page.includes('/legal/')) return html.replace('<!--head-->', renderLegalHead(lang, /^https?:\/\//.test(site) ? site : '')).replace('<!--landing-->', renderLegal(lang));
        return html.replace('<!--head-->', renderHead(lang, /^https?:\/\//.test(site) ? site : '')).replace('<!--landing-->', renderLanding(lang));
      },
    },
    generateBundle() {
      const ok = /^https?:\/\//.test(site);
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nDisallow: /api/\nDisallow: /ws/\n${ok ? `Sitemap: ${site}/sitemap.xml\n` : ''}` });
      if (ok) {
        const url = (p: string, fr = '/', en = '/en/'): string => `  <url><loc>${site}${p}</loc><xhtml:link rel="alternate" hreflang="fr" href="${site}${fr}"/><xhtml:link rel="alternate" hreflang="en" href="${site}${en}"/></url>`;
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${url('/')}\n${url('/en/')}\n${url('/legal/', '/legal/', '/en/legal/')}\n${url('/en/legal/', '/legal/', '/en/legal/')}\n${DOC_PAGES.map((p) => `  <url><loc>${site}${docPath(p.slug)}</loc></url>`).join('\n')}\n</urlset>\n` });
      }
    },
  };
}
