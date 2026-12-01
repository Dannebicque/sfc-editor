// Interface de la recherche : les résultats remplacent la page tant que le champ est rempli.
import { search, type Hit, type Part, type Section } from './search.ts';

const MAX = 10;
const DELAY = 200;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
// Que des nœuds texte : la requête et l'index ne sont jamais interprétés comme du HTML.
const marked = (list: Part[]): (Node | string)[] => list.map((p) => (p.mark ? el('mark', {}, p.text) : p.text));

function item(hit: Hit): HTMLLIElement {
  // La page figure dans le lien : deux sections de même nom restent distinctes dans la liste des liens.
  const link = el('a', { href: hit.url }, el('span', { className: 'hit-title' }, ...marked(hit.title)));
  if (hit.page) link.append(' ', el('span', { className: 'hit-page' }, hit.page));
  return el('li', {}, link, el('p', {}, ...marked(hit.snippet)));
}

export function setupSearch(load: () => Promise<Section[]>): void {
  const form = document.querySelector<HTMLFormElement>('.doc-search');
  const main = document.querySelector<HTMLElement>('.doc-main');
  const article = main?.querySelector<HTMLElement>('.doc-article');
  const input = form?.querySelector('input');
  const status = form?.querySelector<HTMLElement>('[role=status]');
  if (!form || !main || !article || !input || !status) return;

  const count = el('p', { className: 'doc-count' });
  const list = el('ol');
  const close = el('button', { type: 'button', className: 'btn ghost small' }, 'Revenir à la page');
  const title = el('h1', { id: 'doc-results-title' }, 'Recherche');
  const results = el('section', { className: 'doc-results', hidden: true }, title, count, close, list);
  results.setAttribute('aria-labelledby', title.id);
  main.prepend(results);

  let index: Promise<Section[]> | undefined;
  // Chargé à la première utilisation ; après un échec, on réessaiera.
  const loadIndex = (): Promise<Section[]> => (index ??= load().catch((e: unknown) => { index = undefined; throw e; }));

  let timer: number | undefined;
  let scrollBack = 0;
  const links = (): HTMLAnchorElement[] => [...list.querySelectorAll('a')];

  // La requête reste dans l'adresse : « Précédent » depuis un résultat retrouve la liste.
  function remember(query: string): void {
    const url = new URL(location.href);
    if (query) { url.searchParams.set('q', query); url.hash = ''; } else url.searchParams.delete('q');
    history.replaceState(history.state, '', url);
  }

  function show(on: boolean): void {
    if (results.hidden !== on) return;
    if (on) scrollBack = window.scrollY;
    results.hidden = !on;
    article!.hidden = on;
    // Le sommaire collant permet de chercher depuis le bas d'une page : les résultats doivent être visibles.
    if (!on) window.scrollTo({ top: scrollBack, behavior: 'instant' });
    else if (main!.getBoundingClientRect().top < 0) main!.scrollIntoView({ behavior: 'instant' });
  }

  async function run(): Promise<void> {
    window.clearTimeout(timer);
    const query = input!.value.trim();
    remember(query);
    if (!query) { show(false); status!.textContent = ''; return; }
    let sections: Section[];
    try { sections = await loadIndex(); } catch {
      show(true);
      list.replaceChildren();
      count.textContent = status!.textContent = 'La recherche n’a pas pu être chargée. Vérifiez la connexion, puis rechargez la page.';
      return;
    }
    if (input!.value.trim() !== query) return; // la saisie a continué pendant le chargement
    const hits = search(sections, query);
    const n = hits.length;
    const message = n === 0 ? `Aucun résultat pour « ${query} ». Essayez un autre mot ou parcourez le sommaire.`
      : `${n} résultat${n > 1 ? 's' : ''} pour « ${query} »${n > MAX ? ` ; les ${MAX} premiers sont affichés` : ''}.`;
    list.replaceChildren(...hits.slice(0, MAX).map(item));
    count.textContent = message;
    status!.textContent = message;
    show(true);
  }

  function clear(): void {
    input!.value = '';
    void run();
    input!.focus();
  }

  input.addEventListener('focus', () => { void loadIndex().catch(() => {}); });
  input.addEventListener('input', () => {
    window.clearTimeout(timer);
    if (input.value.trim()) timer = window.setTimeout(() => void run(), DELAY); else void run();
  });
  // Entrée : lancer tout de suite et passer au premier résultat.
  form.addEventListener('submit', (e) => { e.preventDefault(); void run().then(() => links()[0]?.focus()); });
  close.addEventListener('click', clear);

  const keys = (e: KeyboardEvent): void => {
    if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'Escape' && input.value) { e.preventDefault(); clear(); return; }
    if (results.hidden || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    const all = links(), i = all.indexOf(document.activeElement as HTMLAnchorElement);
    if (!all.length || (i < 0 && !(document.activeElement === input && e.key === 'ArrowDown'))) return;
    e.preventDefault();
    const next = i + (e.key === 'ArrowDown' ? 1 : -1);
    if (next < 0) input.focus(); else all[Math.min(next, all.length - 1)]!.focus();
  };
  form.addEventListener('keydown', keys);
  results.addEventListener('keydown', keys);

  form.hidden = false;
  const initial = new URLSearchParams(location.search).get('q');
  if (initial) { input.value = initial; void run(); }
}
