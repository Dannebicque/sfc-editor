import { relative, sep } from 'node:path';
import type { Plugin } from 'vite';
import { renderHead, renderLanding } from './render.ts';
import { renderLegal, renderLegalHead } from './legal.ts';

/** Adresse publique de l'instance (VITE_SITE_URL, sans barre finale) : sans elle, pas de canonical ni de sitemap. */
const site = (process.env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '');

/** Génère les deux pages de la landing (/ en français, /en/ en anglais) à partir de `content.ts`, en développement comme en build. */
export function landingPlugin(): Plugin {
  let root = '';
  return {
    name: 'sfc-landing',
    configResolved(config) { root = config.root; },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        // Chemin relatif à la racine Vite : le dossier d'installation peut lui-même contenir « /app/ » (image Docker).
        const page = '/' + relative(root, ctx.filename).split(sep).join('/');
        if (!page.endsWith('index.html') || page.startsWith('/app/')) return html;
        const lang = page.startsWith('/en/') ? 'en' : 'fr';
        if (page.includes('/legal/')) return html.replace('<!--head-->', renderLegalHead(lang, /^https?:\/\//.test(site) ? site : '')).replace('<!--landing-->', renderLegal(lang));
        return html.replace('<!--head-->', renderHead(lang, /^https?:\/\//.test(site) ? site : '')).replace('<!--landing-->', renderLanding(lang));
      },
    },
    generateBundle() {
      const ok = /^https?:\/\//.test(site);
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nDisallow: /api/\nDisallow: /ws/\n${ok ? `Sitemap: ${site}/sitemap.xml\n` : ''}` });
      if (ok) {
        const url = (p: string, fr = '/', en = '/en/'): string => `  <url><loc>${site}${p}</loc><xhtml:link rel="alternate" hreflang="fr" href="${site}${fr}"/><xhtml:link rel="alternate" hreflang="en" href="${site}${en}"/></url>`;
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${url('/')}\n${url('/en/')}\n${url('/legal/', '/legal/', '/en/legal/')}\n${url('/en/legal/', '/legal/', '/en/legal/')}\n</urlset>\n` });
      }
    },
  };
}
