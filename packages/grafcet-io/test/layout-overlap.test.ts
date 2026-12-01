import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { layoutGrafcet } from '../../grafcet-layout/src';
import { importSfcEditXml } from '../src';

/** Aucune étape ni transition ne doit être traversée par la barre d'un lien qui ne la concerne pas. */
describe('mise en page du Separating Station', () => {
  const { model } = importSfcEditXml(readFileSync(new URL('../../../fixtures/sfcedit/separating-station.xml', import.meta.url), 'utf8'), { projectName: 'x' });
  for (const g of model.grafcets) {
    it(`${g.name} : aucune barre ne traverse une étape ou une transition`, () => {
      const lay = layoutGrafcet(g, (s) => s.length * 9);
      const bars = lay.views.flatMap((v) => (v.kind === 'bar' ? [v] : []));
      const hits: string[] = [];
      for (const v of lay.views) {
        if (v.kind !== 'step' && v.kind !== 'trans') continue;
        const hw = v.kind === 'step' ? 22 : 12, hh = v.kind === 'step' ? 38 : 8;
        for (const b of bars) for (const y of b.ys) if (y > v.y + 2 && y < v.y + hh && v.x + hw > b.x1 && v.x - hw < b.x2) hits.push(`${v.kind} ${v.id} / barre y=${y}`);
      }
      expect(hits).toEqual([]);
    });
  }
});

/** Deux convergences ET côte à côte dont les suites divergent : chaque colonne reste distincte, dans l'ordre des branches. */
describe('mise en page des quatre vérins', () => {
  const { model } = importSfcEditXml(readFileSync(new URL('../../../fixtures/sfcedit/quatre-verins.xml', import.meta.url), 'utf8'), { projectName: 'x' });
  const lay = layoutGrafcet(model.grafcets[0]!, (s) => s.length * 9);
  const steps = new Map(lay.views.flatMap((v) => (v.kind === 'step' ? [[v.num, v] as const] : [])));
  const x = (num: string): number => steps.get(num)!.x;

  it('aucune étape ni transition n’en recouvre une autre', () => {
    const boxes = lay.views.flatMap((v) => (v.kind === 'step' || v.kind === 'trans' ? [v] : []));
    const hits = boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => Math.abs(a.y - b.y) < 30 && Math.abs(a.x - b.x) < 40).map((b) => `${a.id} / ${b.id}`));
    expect(hits).toEqual([]);
  });
  it('les branches sont rangées comme dans SFCEdit', () => {
    expect(x('0')).toBeLessThan(x('13'));
    expect([x('17'), x('14'), x('15'), x('16')]).toEqual([x('17'), x('14'), x('15'), x('16')].sort((a, b) => a - b));
    expect(x('XT2')).toBeLessThan(x('XT4'));
    expect(x('18')).toBeLessThan(x('19'));
  });
});
