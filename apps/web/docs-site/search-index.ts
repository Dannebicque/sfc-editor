// Construction de l'index de recherche à partir du Markdown (exécuté par Vite, jamais dans le navigateur).
import { DOC_PAGES, docPath } from './manifest.ts';
import { readDoc, renderMarkdown } from './render.ts';
import type { Section } from './search.ts';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };

/** Texte lu par le lecteur : sans balises (le texte de remplacement des images n'est pas indexé). */
const plain = (html: string): string => html
  .replace(/<\/?(p|li|ul|ol|table|thead|tbody|tr|th|td|div|figure|figcaption|pre|blockquote|br|hr|h[1-6])\b[^>]*>/g, ' ')
  .replace(/<[^>]*>/g, '')
  .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => (e[0] === '#' ? String.fromCodePoint(Number(e[1] === 'x' ? '0' + e.slice(1) : e.slice(1))) : ENTITIES[e] ?? m))
  .replace(/\s+/g, ' ').trim();

export function buildSearchIndex(): Section[] {
  return DOC_PAGES.flatMap((p) => {
    // Découpage aux titres : [introduction, ancre, titre, texte, ancre, titre, texte…].
    const cut = renderMarkdown(readDoc(p.slug)).html.split(/<h[23] id="([^"]+)">(.*?)<\/h[23]>/);
    const sections: Section[] = [{ url: docPath(p.slug), page: p.title, heading: '', text: plain(cut[0]!) }];
    for (let i = 1; i + 2 < cut.length; i += 3) sections.push({ url: `${docPath(p.slug)}#${cut[i]}`, page: p.title, heading: plain(cut[i + 1]!), text: plain(cut[i + 2]!) });
    return p.slug ? sections : sections.map((s) => ({ ...s, minor: true }));
  });
}
