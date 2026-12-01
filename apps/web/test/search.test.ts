import { describe, expect, it } from 'vitest';
import { DOC_PAGES, docPath } from '../docs-site/manifest';
import { renderDocPage } from '../docs-site/render';
import { queryTerms, search, type Part } from '../docs-site/search';
import { buildSearchIndex } from '../docs-site/search-index';

const index = buildSearchIndex();
const urls = (q: string): string[] => search(index, q).map((h) => h.url);
const marks = (list: Part[]): string[] => list.filter((p) => p.mark).map((p) => p.text);

describe('recherche dans la documentation', () => {
  it('indexe chaque page et chaque titre, avec une ancre qui existe', () => {
    for (const p of DOC_PAGES) {
      const html = renderDocPage(p.slug);
      const anchors = [...html.matchAll(/<h[23] id="([^"]+)"/g)].map((m) => `${docPath(p.slug)}#${m[1]}`);
      expect(index.filter((s) => s.page === p.title).map((s) => s.url)).toEqual([docPath(p.slug), ...anchors]);
    }
    for (const s of index) expect(s.text + s.heading, s.url).not.toMatch(/<\/?[a-z]|&[a-z]+;|&#\d|\{\{/);
  });

  it('ignore la casse, les accents, les pluriels et les mots vides', () => {
    expect(urls('RECEPTIVITE')).toEqual(urls('réceptivités'));
    expect(urls('receptivite').length).toBeGreaterThan(0);
    expect(queryTerms('Comment ajouter une étape ?')).toEqual(['ajouter', 'etape']);
    expect(queryTerms('le')).toEqual(['le']);
    expect(queryTerms('divergence en ET')).toEqual(['divergence', 'et']);
  });

  it('place en tête la section dont le titre correspond', () => {
    expect(urls('divergence en ET')[0]).toBe('/docs/construire/#divergence-en-et-mener-des-branches-en-parallele');
    expect(urls('divergence OU')[0]).toBe('/docs/construire/#divergence-en-ou-choisir-une-branche');
    expect(urls('forçages')[0]).toBe('/docs/verifier-simuler/#les-forcages');
    expect(urls('exporter')[0]).toBe('/docs/importer-exporter/#exporter');
    expect(urls('simuler')).toContain('/docs/verifier-simuler/#la-simulation');
  });

  it('fait passer la page d’accueil et les mots très courts au second plan', () => {
    expect(urls('sauvegarde')[0]).toBe('/docs/importer-exporter/#la-sauvegarde-automatique');
    expect(urls('sauvegarde')[1]).not.toMatch(/^\/docs\/(#|$)/);
    const toy = [
      { url: '/a', page: 'P', heading: 'Écran et vue', text: 'divergence' },
      { url: '/b', page: 'P', heading: 'Divergence', text: 'et' },
    ];
    expect(search(toy, 'divergence et')[0]!.url).toBe('/b');
  });

  it('exige tous les mots, et ne remonte pas une section pour le seul titre de sa page', () => {
    expect(urls('divergence zzz')).toEqual([]);
    expect(urls('')).toEqual([]);
    expect(urls('  ?! ')).toEqual([]);
    const toy = [
      { url: '/a', page: 'Classes', heading: '', text: 'Introduction.' },
      { url: '/a#b', page: 'Classes', heading: 'Rendre', text: 'Envoyer son travail.' },
    ];
    expect(search(toy, 'classes').map((h) => h.url)).toEqual(['/a']);
    expect(search(toy, 'classes travail').map((h) => h.url)).toEqual(['/a#b']);
  });

  it('les mots très courts doivent être entiers', () => {
    const toy = [{ url: '/a', page: 'P', heading: '', text: 'La variable X5 et la touche T, puis X50 et Tableau.' }];
    expect(marks(search(toy, 'x5')[0]!.snippet)).toEqual(['X5']);
    expect(marks(search(toy, 't')[0]!.snippet)).toEqual(['T']);
  });

  it('surligne les mots trouvés dans un extrait court, sans altérer le texte', () => {
    const text = `${'avant '.repeat(40)}une étape initiale ${'après '.repeat(40)}`.trim();
    const [hit] = search([{ url: '/a', page: 'Page', heading: 'Étapes', text }], 'etape');
    expect(marks(hit!.title)).toEqual(['Étapes']);
    expect(marks(hit!.snippet)).toEqual(['étape']);
    const shown = hit!.snippet.map((p) => p.text).join('');
    expect(shown.startsWith('… ')).toBe(true);
    expect(shown.endsWith(' …')).toBe(true);
    expect(text).toContain(shown.slice(2, -2));
    expect(shown.length).toBeLessThan(220);
  });
});
