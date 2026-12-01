import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '../landing/landing.css';
import './docs.css';
import { setupSearch } from './search-ui.ts';

// Sommaire : toujours visible sur grand écran, replié par défaut sur petit écran (le <details> reste utilisable au clavier).
const menu = document.querySelector<HTMLDetailsElement>('.doc-menu');
const narrow = window.matchMedia('(max-width: 860px)');
const fold = (): void => { if (menu) menu.open = !narrow.matches; };
narrow.addEventListener('change', fold);
fold();

// Arrivée sur une ancre : les polices et le repli du sommaire peuvent déplacer le texte après le saut. On le refait une fois,
// sauf au rechargement ou au retour en arrière (position restaurée) et si la lecture a déjà commencé.
const arrival = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
if (location.hash && arrival?.type === 'navigate') {
  let moved = false;
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) window.addEventListener(type, () => { moved = true; }, { once: true, passive: true });
  window.addEventListener('load', () => void document.fonts.ready.then(() => {
    if (!moved) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }));
}

setupSearch(() => import('virtual:docs-search-index').then((m) => m.default));
