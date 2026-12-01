/**
 * Recherche dans la documentation : sans dépendance ni service externe, sur un index calculé au build.
 * Insensible à la casse et aux accents ; tous les mots demandés doivent figurer dans la section.
 */

/** Une section de page (ce qui précède le premier titre, puis chaque titre de niveau 2 ou 3). */
export interface Section {
  /** Adresse, ancre comprise. */
  url: string;
  page: string;
  /** Vide pour l'introduction d'une page. */
  heading: string;
  text: string;
  /** Page d'aiguillage (l'accueil) : elle cite tous les sujets, elle passe donc après les pages qui les traitent. */
  minor?: boolean;
}
/** Morceau de texte, à surligner ou non. */
export interface Part { text: string; mark: boolean }
export interface Hit { url: string; page: string; title: Part[]; snippet: Part[] }

interface Word { norm: string; start: number; end: number }

const normalize = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae');
const words = (s: string): Word[] => [...s.matchAll(/[\p{L}\p{M}\p{N}]+/gu)].map((m) => ({ norm: normalize(m[0]), start: m.index, end: m.index + m[0].length }));

/** Mots sans intérêt pour la recherche ; « et » et « ou » restent, ils nomment les divergences. */
const EMPTY = new Set(['a', 'au', 'aux', 'avec', 'comment', 'd', 'dans', 'de', 'des', 'du', 'en', 'je', 'l', 'la', 'le', 'les', 'mes', 'mon', 'ma', 'pour', 'sur', 'un', 'une']);

/** Radical approximatif : « étapes » trouve « étape », « simuler » trouve « simulation ». */
function stem(term: string): string {
  if (term.length >= 6 && term.endsWith('er')) return term.slice(0, -2);
  return term.length > 3 ? term.replace(/[sx]$/, '') : term;
}

/** Les mots très courts (« T », « X5 », « ET ») doivent correspondre exactement, les autres par leur début. */
function matcher(term: string): (word: string) => boolean {
  if (term.length <= 2) return (w) => w === term;
  const s = stem(term);
  return (w) => w.startsWith(s);
}

export function queryTerms(query: string): string[] {
  const all = [...new Set(words(query).map((w) => w.norm))];
  const useful = all.filter((t) => !EMPTY.has(t));
  return useful.length ? useful : all;
}

function parts(text: string, list: Word[], match: ((w: string) => boolean)[], from = 0, to = text.length): Part[] {
  const out: Part[] = [];
  let at = from;
  for (const w of list) {
    if (w.start < from || w.end > to || !match.some((m) => m(w.norm))) continue;
    if (w.start > at) out.push({ text: text.slice(at, w.start), mark: false });
    out.push({ text: text.slice(w.start, w.end), mark: true });
    at = w.end;
  }
  if (at < to) out.push({ text: text.slice(at, to), mark: false });
  return out;
}

const BEFORE = 6, AFTER = 20;

/** Extrait autour du passage qui réunit le plus de mots demandés. */
function snippet(text: string, list: Word[], match: ((w: string) => boolean)[]): Part[] {
  if (!list.length) return [];
  let best = 0, bestScore = 0;
  list.forEach((w, i) => {
    if (!match.some((m) => m(w.norm))) return;
    const near = list.slice(i, i + AFTER);
    const score = match.filter((m) => near.some((n) => m(n.norm))).length;
    if (score > bestScore) { best = i; bestScore = score; }
  });
  const first = Math.max(0, best - BEFORE), last = Math.min(list.length - 1, first + BEFORE + AFTER);
  const from = first ? list[first]!.start : 0, to = last === list.length - 1 ? text.length : list[last]!.end;
  const out = parts(text, list, match, from, to);
  if (from > 0) out.unshift({ text: '… ', mark: false });
  if (to < text.length) out.push({ text: ' …', mark: false });
  return out;
}

/** Les mots demandés se suivent-ils, dans l'ordre ? */
const phrase = (list: Word[], match: ((w: string) => boolean)[]): boolean =>
  match.length > 1 && list.some((_, i) => match.every((m, j) => { const w = list[i + j]; return w !== undefined && m(w.norm); }));

/** Sections correspondant à la requête, les plus pertinentes d'abord (à égalité : l'ordre de la documentation). */
export function search(index: readonly Section[], query: string): Hit[] {
  const terms = queryTerms(query);
  const match = terms.map(matcher);
  // Un mot très court (« et », « ou ») est fréquent : dans un titre, il pèse bien moins qu'un mot plein.
  const weight = terms.map((t) => (t.length <= 2 ? 0.2 : 1));
  if (!match.length) return [];
  const found: { score: number; hit: Hit }[] = [];
  for (const s of index) {
    const title = s.heading || s.page;
    const head = words(title), page = s.heading ? words(s.page) : [], body = words(s.text);
    let score = 0, own = false;
    const everywhere = match.every((m, i) => {
      const inHead = head.some((w) => m(w.norm)), inPage = page.some((w) => m(w.norm));
      const inBody = Math.min(3, body.filter((w) => m(w.norm)).length);
      own ||= inHead || inBody > 0;
      score += ((inHead ? 10 : 0) + (inPage ? 4 : 0) + inBody) * weight[i]!;
      return inHead || inPage || inBody > 0;
    });
    // Le seul titre de la page ne suffit pas : sinon toutes ses sections remonteraient.
    if (!everywhere || !own) continue;
    score += (phrase(head, match) ? 10 : 0) + (phrase(body, match) ? 3 : 0);
    if (s.minor) score *= 0.3;
    found.push({ score, hit: { url: s.url, page: s.heading ? s.page : '', title: parts(title, head, match), snippet: snippet(s.text, body, match) } });
  }
  return found.sort((a, b) => b.score - a.score).map((f) => f.hit);
}
