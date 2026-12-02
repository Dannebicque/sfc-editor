import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import {
  checkGraph, DEFAULT_PROFILE, describeId, isProfile, duplicateGrafcet, flatten, migrateProject, newGrafcet, nodesOf, parseRecept, stats as statsOf, validateGrafcet,
  type Grafcet, type Project, type TreeProject, type ValidationProfile,
} from '@grafcet/core';
import { collabGrafcetId } from '@grafcet/collab';
import { LS_PREFIX, T, lang } from '../i18n';
import { demoProject, syncDemo } from '../demo';
import { track } from '../usage';
import { exceeded, overLimit, type LimitKind, type Limits } from '../limits';
import { useUiStore } from './ui';

const STORAGE_KEY = LS_PREFIX;
const PROFILE_KEY = LS_PREFIX + '-profile';

/**
 * Profil de vérification par défaut. Aujourd'hui : le dernier choix local, sinon `grafcet`.
 * Point d'extension prévu : un profil par défaut lié au compte connecté (voir la phase « serveur »).
 */
function defaultProfile(): ValidationProfile {
  try { const v = localStorage.getItem(PROFILE_KEY); if (isProfile(v)) return v; } catch { /* ignoré */ }
  return DEFAULT_PROFILE;
}

interface HistoryEntry { p: string; sel: string | null; a: string }

function loadSaved(): { project: Project; activeId: string } | null {
  try {
    const o = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (o && o.project && Array.isArray(o.project.grafcets) && o.project.grafcets.length) {
      // Un projet mémorisé avec l'ancien modèle (arbre de blocs) est converti en séquences + liens.
      const project: Project = o.project.grafcets.some((g: { items?: unknown }) => Array.isArray(g.items)) ? migrateProject(o.project as TreeProject) : o.project;
      if (project.grafcets.every((g: Grafcet) => Array.isArray(g.seqs) && !checkGraph(g))) return { project, activeId: o.activeId };
    }
  } catch { /* stockage indisponible ou contenu invalide */ }
  return null;
}

/**
 * Document (projet) + historique annuler/rétablir + persistance locale.
 * Toute modification passe par `mutate` : on travaille sur une copie, et on ne crée une entrée d'historique que si le projet a changé.
 */
export const useProjectStore = defineStore('project', () => {
  const saved = loadSaved();
  const project = ref<Project>(syncDemo(saved ? saved.project : demoProject(lang.value), lang.value));
  const activeId = ref<string>(
    saved && project.value.grafcets.some((g) => g.id === saved.activeId) ? saved.activeId : project.value.grafcets[0]!.id,
  );
  const past = ref<HistoryEntry[]>([]);
  const future = ref<HistoryEntry[]>([]);
  const coalesce = { key: null as string | null, t: 0 };

  const profile = ref<ValidationProfile>(defaultProfile());
  function setProfile(p: ValidationProfile): void {
    profile.value = p;
    try { localStorage.setItem(PROFILE_KEY, p); } catch { /* ignoré */ }
  }

  const activeG = computed<Grafcet>(() => project.value.grafcets.find((g) => g.id === activeId.value) ?? project.value.grafcets[0]!);
  /** Numéros d'étapes de tout le projet : une réceptivité peut référencer une étape d'un autre GRAFCET (Xn). */
  const knownSteps = computed(() => {
    const out = new Set<string>();
    for (const g of project.value.grafcets) for (const it of nodesOf(g)) if (it.kind === 'step') out.add(it.num);
    return out;
  });
  const issues = computed(() => validateGrafcet(activeG.value, { knownSteps: knownSteps.value, profile: profile.value, project: project.value }));
  const issueErr = computed(() => issues.value.filter((i) => i.level === 'error').length);
  const flat = computed(() => flatten(activeG.value));
  const stats = computed(() => statsOf(activeG.value));
  const sums = computed(() => {
    const o: Record<string, { steps: number; trans: number; err: number; warn: number }> = {};
    for (const g of project.value.grafcets) {
      const s = statsOf(g);
      const iss = validateGrafcet(g, { knownSteps: knownSteps.value, profile: profile.value, project: project.value });
      o[g.id] = { steps: s.steps, trans: s.trans, err: iss.filter((i) => i.level === 'error').length, warn: iss.filter((i) => i.level === 'warning').length };
    }
    return o;
  });
  const varList = computed(() => {
    const set = new Set<string>();
    for (const it of nodesOf(activeG.value)) {
      if (it.kind === 'trans' && it.recept) parseRecept(it.recept).vars.forEach((v) => set.add(v));
      if (it.kind === 'step') it.actions.forEach((a) => { if (a.label) set.add(a.label); });
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  });

  /**
   * Projet en ligne (ADR 0005) : le projet affiché vient du serveur. On ne l'écrit jamais dans le stockage local (il écraserait le
   * projet local de la personne) et, en lecture seule, aucune modification n'est appliquée.
   */
  const online = ref(false);
  /** Limites de l'essai sans compte ; `null` : aucune. Posées par le store `account`. */
  const limits = ref<Limits | null>(null);
  const limitMsg = (k: LimitKind): string => T('lim_' + k, { n: limits.value![k] });
  const readOnly = ref(false);
  let stash: { project: Project; activeId: string } | null = null;
  function enterOnline(p: Project, readonly: boolean): void {
    if (!online.value) stash = { project: project.value, activeId: activeId.value };
    clearTimeout(persistTimer);
    online.value = true;
    readOnly.value = readonly;
    project.value = p;
    activeId.value = p.grafcets.some((g) => g.id === activeId.value) ? activeId.value : p.grafcets[0]!.id;
    past.value = []; future.value = []; coalesce.key = null;
  }
  /** Revient au projet local d'avant l'ouverture du projet en ligne. */
  function leaveOnline(): void {
    if (!online.value) return;
    online.value = false; readOnly.value = false;
    const back = stash ?? loadSaved();
    stash = null;
    project.value = back ? back.project : demoProject(lang.value);
    activeId.value = back && project.value.grafcets.some((g) => g.id === back.activeId) ? back.activeId : project.value.grafcets[0]!.id;
    past.value = []; future.value = []; coalesce.key = null;
  }
  /** Mise à jour reçue du serveur : n'entre pas dans l'historique annuler/rétablir (qui ne concerne que mes modifications). */
  function applyRemote(p: Project): void {
    if (!online.value || JSON.stringify(p) === JSON.stringify(project.value)) return;
    project.value = p;
    if (!p.grafcets.some((g) => g.id === activeId.value)) activeId.value = p.grafcets[0]!.id;
  }

  let persistTimer: ReturnType<typeof setTimeout> | undefined;
  function persist(): void {
    if (online.value) return;
    clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ project: project.value, activeId: activeId.value })); } catch { /* ignoré */ }
    }, 400);
  }

  /** Applique `fn` sur une copie du projet (et du GRAFCET actif). Renvoie le résultat de `fn`. */
  function mutate<R>(fn: (g: Grafcet, P: Project) => R, opts: { key?: string } = {}): R {
    const ui = useUiStore();
    const before = JSON.stringify(project.value);
    const draft: Project = JSON.parse(before);
    const g = draft.grafcets.find((x) => x.id === activeId.value)!;
    const res = fn(g, draft);
    if (JSON.stringify(draft) === before) return res;
    if (readOnly.value) { ui.announce(T('collab_readonly_blocked')); return res; }
    const over = exceeded(JSON.parse(before) as Project, draft, limits.value);
    if (over) { ui.announce(limitMsg(over)); ui.limitHit = over; track('limit_' + over as 'limit_grafcets' | 'limit_steps'); return res; }
    const now = performance.now();
    if (!(opts.key && coalesce.key === opts.key && now - coalesce.t < 900)) {
      past.value.push({ p: before, sel: ui.sel, a: activeId.value });
      if (past.value.length > 200) past.value.shift();
    }
    coalesce.key = opts.key || null;
    coalesce.t = now;
    future.value = [];
    project.value = draft;
    persist();
    return res;
  }

  function restore(e: HistoryEntry): void {
    const ui = useUiStore();
    const back = JSON.parse(e.p) as Project;
    if (online.value) {
      // En collaboration, annuler ne défait que MES modifications : on ne remet que le GRAFCET concerné, sans écraser le travail des autres.
      const cur: Project = JSON.parse(JSON.stringify(project.value));
      const was = back.grafcets.find((g) => g.id === e.a), i = cur.grafcets.findIndex((g) => g.id === e.a);
      if (was && i >= 0) cur.grafcets[i] = was;
      else if (was) cur.grafcets.push(was);
      else if (i >= 0 && cur.grafcets.length > 1) cur.grafcets.splice(i, 1);
      cur.name = back.name;
      cur.counter = Math.max(cur.counter, back.counter); cur.gcount = Math.max(cur.gcount, back.gcount);
      project.value = cur;
    } else project.value = back;
    activeId.value = project.value.grafcets.some((g) => g.id === e.a) ? e.a : project.value.grafcets[0]!.id;
    ui.sel = e.sel && describeId(activeG.value, e.sel) ? e.sel : null;
    coalesce.key = null;
    persist();
  }
  function undo(): void {
    const ui = useUiStore();
    if (readOnly.value) return;
    const e = past.value.pop();
    if (!e) return;
    future.value.push({ p: JSON.stringify(project.value), sel: ui.sel, a: activeId.value });
    restore(e);
    ui.announce(T('a_undo'));
  }
  function redo(): void {
    const ui = useUiStore();
    if (readOnly.value) return;
    const e = future.value.pop();
    if (!e) return;
    past.value.push({ p: JSON.stringify(project.value), sel: ui.sel, a: activeId.value });
    restore(e);
    ui.announce(T('a_redo'));
  }

  /** Remplace le projet en conservant l'historique (utilisé par l'import). */
  function replaceProject(next: Project, opts: { enforce?: boolean } = {}): void {
    const ui = useUiStore();
    if (readOnly.value) { ui.announce(T('collab_readonly_blocked')); return; }
    const over = opts.enforce ? overLimit(next, limits.value) : null;
    if (over) { ui.limitHit = over; track('limit_' + over as 'limit_grafcets' | 'limit_steps'); throw new Error(limitMsg(over)); }
    past.value.push({ p: JSON.stringify(project.value), sel: ui.sel, a: activeId.value });
    future.value = [];
    project.value = next;
    persist();
  }

  function renameGrafcet(v: string): void { mutate((g) => { g.name = v; }, { key: 'rg' }); }
  function renameProject(v: string): void { mutate((_g, P) => { P.name = v; }, { key: 'rp' }); }
  function addGrafcet(): string {
    return mutate((_g, P) => {
      const ng = newGrafcet(P, 'GRAFCET ' + (P.grafcets.length + 1));
      if (online.value) ng.id = collabGrafcetId(P.gcount);
      P.grafcets.push(ng);
      return ng.id;
    });
  }
  function dupGrafcet(): string {
    return mutate((g, P) => {
      const c = duplicateGrafcet(P, g, g.name + T('g_copy'));
      if (online.value) c.id = collabGrafcetId(P.gcount);
      P.grafcets.push(c);
      return c.id;
    });
  }
  /**
   * Supprime le GRAFCET actif. Un projet garde toujours au moins un GRAFCET : supprimer le dernier le remplace par un GRAFCET vierge.
   */
  function delGrafcet(): string | null {
    return mutate((g, P) => {
      if (P.grafcets.length < 2) {
        const fresh = newGrafcet(P, 'GRAFCET 1');
        if (online.value) fresh.id = collabGrafcetId(P.gcount);
        P.grafcets = [fresh];
        return fresh.id;
      }
      const i = P.grafcets.findIndex((x) => x.id === g.id);
      P.grafcets.splice(i, 1);
      return P.grafcets[Math.max(0, i - 1)]!.id;
    });
  }

  /** Projet vierge : un seul GRAFCET, réduit à son étape initiale. Annulable (l'historique est conservé). */
  function newProject(): string | null {
    if (online.value || readOnly.value) return null;
    const next: Project = { name: T('proj_blank'), counter: 1, gcount: 1, grafcets: [] };
    next.grafcets.push(newGrafcet(next, 'GRAFCET 1'));
    replaceProject(next);
    activeId.value = next.grafcets[0]!.id;
    persist();
    return activeId.value;
  }

  /** Quand la langue change, un projet resté identique à la démo est retraduit (l'historique est alors réinitialisé). */
  function syncDemoLanguage(): void {
    const swapped = syncDemo(project.value, lang.value);
    if (swapped !== project.value) {
      project.value = swapped;
      past.value = [];
      future.value = [];
      coalesce.key = null;
      persist();
    }
  }

  return {
    project, activeId, activeG, profile, setProfile, knownSteps, past, future, issues, issueErr, flat, stats, sums, varList,
    online, readOnly, limits, enterOnline, leaveOnline, applyRemote,
    persist, mutate, undo, redo, replaceProject, renameGrafcet, renameProject, addGrafcet, dupGrafcet, delGrafcet, newProject, syncDemoLanguage,
  };
});
