import { readFileSync } from 'node:fs';
import { Marked, Renderer, type Tokens } from 'marked';
import { FREE_ONLINE_PROJECTS, GUEST_LIMITS } from '../../../packages/editor/src/limits-config.ts';
import { DOC_GROUPS, DOC_PAGES, docPath, type DocPage } from './manifest.ts';

/** Valeurs lues dans le code : la documentation ne peut pas annoncer d'autres chiffres que ceux appliqués. */
const VALUES: Record<string, string> = {
  guestGrafcets: String(GUEST_LIMITS.grafcets), guestSteps: String(GUEST_LIMITS.steps), onlineProjects: String(FREE_ONLINE_PROJECTS),
};

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Ancre d'un titre : sans accents ni ponctuation. */
export const slugify = (s: string): string => s.replace(/<[^>]*>/g, '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/&[a-z#0-9]+;/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const publicDir = new URL('../public', import.meta.url);
/** Dimensions d'un PNG (en-tête IHDR), pour réserver la place de l'image avant son chargement. */
function pngSize(src: string): string {
  try {
    const b = readFileSync(new URL('.' + src, publicDir.href + '/'));
    // Les captures sont prises en double résolution : on les affiche à leur taille d'origine.
    return ` width="${Math.round(b.readUInt32BE(16) / 2)}" height="${Math.round(b.readUInt32BE(20) / 2)}"`;
  } catch { return ''; }
}

export interface Heading { id: string; text: string }

/** Markdown (rédigé dans le dépôt, donc de confiance) → HTML, avec la liste des titres de niveau 2. */
export function renderMarkdown(source: string): { html: string; headings: Heading[] } {
  const headings: Heading[] = [];
  const seen = new Set<string>();
  const figure = (t: Tokens.Image): string => `<figure><img src="${esc(t.href)}" alt="${esc(t.text)}"${pngSize(t.href)} loading="lazy" />${t.title ? `<figcaption>${esc(t.title)}</figcaption>` : ''}</figure>\n`;
  const md = new Marked({
    renderer: {
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        let id = slugify(inner);
        for (let n = 2; seen.has(id); n++) id = `${slugify(inner)}-${n}`;
        seen.add(id);
        if (depth === 2) headings.push({ id, text: inner });
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
      },
      // Une image seule dans son paragraphe devient une figure (un <figure> ne peut pas être dans un <p>).
      paragraph({ tokens }) { return tokens.length === 1 && tokens[0]!.type === 'image' ? figure(tokens[0] as Tokens.Image) : `<p>${this.parser.parseInline(tokens)}</p>\n`; },
      // Tableaux larges : défilement horizontal, accessible au clavier.
      table(token) {
        const label = token.header.map((c) => c.text.replace(/<[^>]*>|`/g, '')).join(', ');
        return `<div class="doc-table" tabindex="0" role="region" aria-label="${esc('Tableau : ' + label)}">${Renderer.prototype.table.call(this, token)}</div>\n`;
      },
    },
  });
  const filled = source.replace(/\{\{(\w+)\}\}/g, (m, k: string) => VALUES[k] ?? m);
  return { html: md.parse(filled, { async: false }), headings };
}

export const readDoc = (slug: string): string => readFileSync(new URL(`./fr/${slug || 'index'}.md`, import.meta.url), 'utf8');

const LOGO = '<span class="logo" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="1.5" width="6" height="4"/><path d="M8 5.5v2.2M5.8 7.7h4.4M8 7.7v1.6"/><rect x="5" y="9.3" width="6" height="4"/></svg></span>';

/** Masqué tant que le script n'est pas chargé : sans JavaScript, le champ ne servirait à rien. */
const SEARCH = `<form class="doc-search" role="search" action="/docs/" hidden>
      <label for="doc-q">Rechercher dans la documentation</label>
      <input id="doc-q" type="search" name="q" autocomplete="off" spellcheck="false" enterkeyhint="search" />
      <p class="sr" role="status"></p>
    </form>`;

function menu(current: string): string {
  return DOC_GROUPS.map((g) => `<p class="doc-group" id="g-${slugify(g.title)}">${g.title}</p><ul aria-labelledby="g-${slugify(g.title)}">${g.pages.map((p) =>
    `<li><a href="${docPath(p.slug)}"${p.slug === current ? ' aria-current="page"' : ''}>${p.slug ? p.title : 'Accueil'}</a></li>`).join('')}</ul>`).join('');
}

function pager(page: DocPage): string {
  const i = DOC_PAGES.indexOf(page), prev = DOC_PAGES[i - 1], next = DOC_PAGES[i + 1];
  const link = (p: DocPage, cls: string, label: string): string => `<a class="${cls}" href="${docPath(p.slug)}"><span>${label}</span> ${p.title}</a>`;
  return `<nav class="doc-pager" aria-label="Page précédente et suivante">${prev ? link(prev, 'prev', 'Précédent :') : ''}${next ? link(next, 'next', 'Suivant :') : ''}</nav>`;
}

const pageOf = (slug: string): DocPage => {
  const p = DOC_PAGES.find((x) => x.slug === slug);
  if (!p) throw new Error(`Page de documentation inconnue : « ${slug} » (voir docs-site/manifest.ts)`);
  return p;
};

export function renderDocPage(slug: string): string {
  const page = pageOf(slug);
  const { html, headings } = renderMarkdown(readDoc(slug));
  const toc = headings.length > 1 ? `<nav class="doc-toc" aria-labelledby="toc-t"><p id="toc-t">Sur cette page</p><ul>${headings.map((h) => `<li><a href="#${h.id}">${h.text}</a></li>`).join('')}</ul></nav>` : '';
  return `
<a class="skip" href="#main">Aller au contenu</a>
<header class="top">
  <div class="wrap bar">
    <a class="brand" href="/" aria-label="SFC Editor, accueil">${LOGO}<span class="name">SFC Editor</span></a>
    <a class="doc-home" href="/docs/">Documentation</a>
    <a class="btn primary small doc-open" href="/app/">Ouvrir l’éditeur</a>
  </div>
</header>
<div class="wrap doc-layout">
  <div class="doc-side">
    ${SEARCH}
    <details class="doc-menu" open><summary>Sommaire</summary><nav aria-label="Documentation">${menu(slug)}</nav></details>
  </div>
  <main id="main" class="doc-main" tabindex="-1">
    <div class="doc-article">
    <h1>${page.title}</h1>
    ${toc}
    ${html}
    ${pager(page)}
    </div>
  </main>
</div>
<footer class="foot"><div class="wrap">
  <p>SFC Editor · Code sous licence MPL-2.0</p>
  <nav aria-label="Liens utiles"><a href="https://github.com/Dannebicque/sfc-editor/issues">Signaler un problème</a><a href="/legal/#mentions">Mentions légales</a><a href="/legal/#privacy">Confidentialité</a></nav>
</div></footer>`;
}

export function renderDocHead(slug: string, site = ''): string {
  const p = pageOf(slug);
  const title = slug ? `${p.title} — Documentation SFC Editor` : 'Documentation — SFC Editor';
  return `<title>${esc(title)}</title>
    <meta name="description" content="${esc(p.description)}" />${site ? `\n    <link rel="canonical" href="${site}${docPath(slug)}" />` : ''}`;
}
