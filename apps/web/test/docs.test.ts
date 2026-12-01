import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KEYMAP } from '../../../packages/editor/src/i18n';
import { DOC_PAGES, docPath } from '../docs-site/manifest';
import { readDoc, renderDocHead, renderDocPage } from '../docs-site/render';

const root = new URL('../', import.meta.url);
const exists = (p: string): boolean => existsSync(new URL(p, root));
const pages = new Map(DOC_PAGES.map((p) => [docPath(p.slug), renderDocPage(p.slug)]));
const all = (html: string, re: RegExp): string[] => [...html.matchAll(re)].map((m) => m[1]!);

describe('documentation (/docs/)', () => {
  it('chaque page du plan a son Markdown et son fichier HTML, sans orphelin', () => {
    const slugs = DOC_PAGES.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(readdirSync(new URL('docs-site/fr', root)).sort()).toEqual(slugs.map((s) => `${s || 'index'}.md`).sort());
    const dirs = readdirSync(new URL('docs', root), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    expect(dirs.sort()).toEqual(slugs.filter(Boolean).sort());
    for (const s of slugs) expect(exists(`docs/${s ? s + '/' : ''}index.html`)).toBe(true);
  });

  it('les liens internes et leurs ancres existent', () => {
    for (const [path, html] of pages) {
      for (const href of all(html, /href="((?:\/docs\/|#)[^"]*)"/g)) {
        const [target, anchor] = href.split('#') as [string, string | undefined];
        const dest = pages.get(target || path);
        expect(dest, `${path} → ${href}`).toBeDefined();
        if (anchor) expect(dest, `${path} → ${href}`).toContain(`id="${anchor}"`);
      }
    }
  });

  it('chaque image existe, a un texte de remplacement et des dimensions', () => {
    const used = new Set<string>();
    for (const [path, html] of pages) {
      for (const img of html.match(/<img [^>]*>/g) ?? []) {
        const src = /src="([^"]+)"/.exec(img)![1]!;
        used.add(src.split('/').pop()!);
        expect(exists('public' + src), `${path} : ${src}`).toBe(true);
        expect(/alt="([^"]{20,})"/.test(img), `${path} : ${src} sans description`).toBe(true);
        expect(img).toMatch(/width="\d+" height="\d+"/);
      }
    }
    expect(readdirSync(new URL('public/docs-img', root)).sort()).toEqual([...used].sort());
  });

  it('structure accessible : un seul h1, des titres sans saut de niveau, des ancres uniques, la page courante signalée', () => {
    for (const [path, html] of pages) {
      const levels = all(html, /<h([1-6])[ >]/g).map(Number);
      expect(levels.filter((l) => l === 1), path).toHaveLength(1);
      levels.reduce((prev, l) => { expect(l, `${path} : saut de h${prev} à h${l}`).toBeLessThanOrEqual(prev + 1); return l; }, 1);
      const ids = all(html, / id="([^"]+)"/g);
      expect(new Set(ids).size, path).toBe(ids.length);
      expect(all(html, /href="([^"]+)" aria-current="page"/g), path).toEqual([path]);
      expect(html).toContain('href="#main"');
      expect(html).not.toMatch(/\{\{\w+\}\}|<script|\son\w+="/);
    }
  });

  it('a un titre et une description par page', () => {
    for (const p of DOC_PAGES) {
      expect(renderDocHead(p.slug, 'https://exemple.fr')).toContain(`href="https://exemple.fr${docPath(p.slug)}"`);
      expect(p.description.length).toBeGreaterThan(30);
    }
    expect(() => renderDocPage('inconnue')).toThrow();
  });

  it('annonce les raccourcis réellement appliqués par l’éditeur', () => {
    const md = readDoc('clavier-accessibilite');
    for (const key of Object.values(KEYMAP.fr)) expect(md).toContain(`<kbd>${key}</kbd>`);
    for (const key of [KEYMAP.en.step, KEYMAP.en.jump]) expect(md).toContain(`<kbd>${key}</kbd>`);
  });
});
