import { exprDisplay, wrapExpr, type ExprSegment } from './expr';
import { docOrder, indexOf, type Grafcet, type GraphIndex, type HLink, type Jump, type Node, type Seq } from '@grafcet/core';

export const GEO = { stepW: 44, stepH: 40, transH: 40, tick: 9, actH: 26, actGap: 14, pad: 18, bar: 6, seqGap: 40, ov: 6, jumpH: 46, arrivalH: 28, sideArrivalH: 40, sideArrivalDx: 40, xBox: 30, maxRecept: 300, maxAct: 240, recLine: 17 } as const;

/** Mesure de la largeur d'un texte en pixels (fournie par le moteur de rendu). */
export type TextWidth = (s: string) => number;

export interface Line { x1: number; y1: number; x2: number; y2: number }
/** `mark` : pictogramme du déclenchement (drapeau : sur événement ; ▲ : à l'activation ; ▼ : à la désactivation), dessiné dans une marge de la case `markCell`. */
export type ActionMark = 'event' | 'activation' | 'deactivation';
export interface ActionView { i: number; x: number; y: number; /** Hauteur de la ligne d'action (plusieurs lignes de texte si le texte est long). */ h: number; condLines: ExprSegment[][]; labLines: ExprSegment[][]; condW: number; labW: number; cond: string; text: string; cell: boolean; mark: ActionMark | null; markCell: 'cond' | 'label'; labPad: number }
interface BoxBase { id: string; x: number; y: number; l: number; r: number; h: number }
/** `arrivals` : numéros des étapes d'où part un renvoi vers cet élément ; affichés avec une flèche entrante à l'abscisse `arrX` : au-dessus de l'élément, ou à côté du trait qui l'alimente déjà. */
export interface StepView extends BoxBase { kind: 'step'; num: string; w: number; macro: boolean; task: boolean; role: 'entry' | 'exit' | null; name: string; initial: boolean; acts: ActionView[]; arrivals: string[]; arrX: number; ay: number }
export interface TransView extends BoxBase { kind: 'trans'; num: number; recept: string; /** Réceptivité coupée en lignes (barres de négation comprises). */ lines: ExprSegment[][]; /** Commentaire, à droite de la réceptivité (abscisse relative `commentDx`). */ commentLines: ExprSegment[][]; commentDx: number; arrivals: string[]; arrX: number; ay: number; acts: ActionView[] }
/** `line` : renvoi tracé comme un trait continu vers la séquence cible (pas de flèche ni d'étiquette). */
export interface JumpView extends BoxBase { kind: 'jump'; label: string; broken: boolean; line?: boolean }
/** Barre d'un lien : une ligne pour un lien OU, deux pour un lien ET. `open` : lien sans séquence amont (divergence) ou aval (convergence). */
export interface BarView { kind: 'bar'; id: string; link: 'div' | 'conv'; op: 'or' | 'and'; open: boolean; ys: number[]; x1: number; x2: number }
/** Emplacement « X » d'une séquence vide. */
/** `through` : branche vide qui relie directement une barre de divergence à une barre de convergence (dessinée comme un simple trait). */
export interface PlaceholderView extends BoxBase { kind: 'seq'; through?: boolean }
export type View = StepView | TransView | JumpView | BarView | PlaceholderView;
/** Point d'ancrage du curseur : position de l'élément et de l'emplacement d'insertion (slot). */
export interface Focus {
  id: string; x: number; y: number;
  /** Emplacement d'insertion APRÈS l'élément. */
  slot: { x: number; y: number } | null;
  /** Emplacement d'insertion AVANT l'élément. */
  slotBefore: { x: number; y: number } | null;
}
export interface Layout { lines: Line[]; views: View[]; focus: Focus[]; bounds: { x: number; y: number; w: number; h: number } }

interface ActRow { condLines: ExprSegment[][]; labLines: ExprSegment[][]; h: number }
interface ActGeom { condW: number; labW: number; w: number; labPad: number; rows: ActRow[]; total: number }
interface Measure { l: number; r: number; h: number; ag?: ActGeom | null }

/**
 * Mise en page d'un GRAFCET : les positions sont CALCULÉES depuis les séquences et les liens, jamais stockées.
 *  - verticalement : une séquence commence sous la barre de la divergence qui l'ouvre, ou sous la barre de la convergence
 *    dont elle est l'aval ; une convergence est placée sous la plus basse de ses branches ;
 *  - horizontalement : les arbres de divergences sont disposés comme des arbres, une séquence aval de convergence est
 *    centrée sous ses branches, puis les chevauchements sont résolus.
 */
export function layoutGrafcet(g: Grafcet, tw: TextWidth): Layout {
  const ix = indexOf(g);
  const lines: Line[] = [];
  const views: View[] = [];
  const focus: Focus[] = [];
  const L = (x1: number, y1: number, x2: number, y2: number) => lines.push({ x1, y1, x2, y2 });
  const seqs = docOrder(g);

  /* ---- renvois : numéros des étapes d'où l'on arrive, par cible ---- */
  const stepBefore = (s: Seq, seen = new Set<string>()): string | null => {
    if (seen.has(s.id)) return null;
    seen.add(s.id);
    for (let i = s.items.length - 1; i >= 0; i--) if (s.items[i]!.kind === 'step') return String(s.items[i]!.num);
    const su = ix.startUse.get(s.id);
    if (!su) return null;
    if (su.role === 'child') { const b = su.link.base ? ix.seq.get(su.link.base) : undefined; return b ? stepBefore(b, seen) : null; }
    for (const n of su.link.nodes) { const x = ix.seq.get(n); const r = x ? stepBefore(x, seen) : null; if (r) return r; }
    return null;
  };
  /* ---- renvois tracés en trait continu : cible = début d'une séquence libre, atteinte par ce seul renvoi ---- */
  const contJ = new Map<string, Jump>(), contTo = new Map<string, string>(); // source → renvoi ; cible → source
  for (const j of g.jumps) {
    const t = j.to ? ix.node.get(j.to) : undefined, from = ix.seq.get(j.from);
    if (!t || !from || !from.items.length || t.idx !== 0 || t.seq.id === j.from) continue;
    if (ix.startUse.has(t.seq.id) || contTo.has(t.seq.id) || contJ.has(j.from)) continue;
    if (g.jumps.filter((o) => o.to === j.to).length !== 1) continue;
    // la cible ne doit pas déjà être en amont de la source (boucle) : on la relie seulement si le dessin reste un arbre
    const seen = new Set<string>();
    let loops = false;
    const walk = (id: string): void => { if (loops || seen.has(id)) return; seen.add(id); if (id === j.from) { loops = true; return; } const e = ix.endUse.get(id); const nx: string[] = []; if (e && 'link' in e) { if (e.role === 'base') nx.push(...e.link.nodes); else if (e.link.kind === 'conv' && e.link.base) nx.push(e.link.base); } const c = contJ.get(id); if (c?.to) { const tt = ix.node.get(c.to); if (tt) nx.push(tt.seq.id); } nx.forEach(walk); };
    walk(t.seq.id);
    if (loops) continue;
    contJ.set(j.from, j); contTo.set(t.seq.id, j.from);
  }

  const arrivalsOf = new Map<string, string[]>();
  for (const j of g.jumps) {
    if (contJ.get(j.from) === j) continue;
    const from = ix.seq.get(j.from);
    const n = from ? stepBefore(from) : null;
    if (!j.to || n === null) continue;
    const a = arrivalsOf.get(j.to) ?? [];
    if (!a.includes(n)) a.push(n);
    arrivalsOf.set(j.to, a);
  }
  const arrivals = (id: string): string[] => arrivalsOf.get(id) ?? [];
  /** Un trait arrive-t-il déjà par le haut (élément précédent, barre ou renvoi continu) ? */
  const fed = (id: string): boolean => { const p = ix.node.get(id); return !!p && (p.idx > 0 || ix.startUse.has(p.seq.id) || contTo.has(p.seq.id)); };
  const labelHalf = (id: string): number => tw(arrivals(id).join(', ')) / 2 + 4;
  /** Décalage (vers la gauche) d'un renvoi entrant qui rejoint un trait existant ; 0 : il arrive par le haut. */
  const arrDx = (id: string): number => (arrivals(id).length && fed(id) ? Math.max(GEO.sideArrivalDx, labelHalf(id) + 12) : 0);
  const arrTop = (id: string): number => (!arrivals(id).length ? 0 : arrDx(id) ? GEO.sideArrivalH : GEO.arrivalH);
  const arrLeft = (id: string): number => (arrivals(id).length ? arrDx(id) + labelHalf(id) : 0);
  const arrRight = (id: string): number => (arrivals(id).length && !arrDx(id) ? labelHalf(id) : 0);

  const actText = (a: { kind: string; label: string }) => a.label || '?';
  const MARK_W = 16;
  const markOf = (a: { kind: string }, onTrans: boolean): ActionMark | null => (onTrans || a.kind === 'event' ? 'event' : a.kind === 'activation' ? 'activation' : a.kind === 'deactivation' ? 'deactivation' : null);
  const jumpLabel = (to: string | null) => {
    const t = to ? ix.node.get(to)?.item : undefined;
    return !t ? '?' : t.kind === 'step' ? String(t.num) : '(' + t.num + ')';
  };
  const sw = (it: Extract<Node, { kind: 'step' }>) => Math.max(GEO.stepW, Math.ceil(tw(it.num)) + 16);
  const lineW = (ls: ExprSegment[][]): number => Math.max(0, ...ls.map((l) => tw(l.map((x) => x.t).join(''))));
  /** Hauteur d'une ligne d'action de `n` lignes de texte (la première ligne laisse de l'air sous la barre de négation). */
  const rowH = (n: number): number => GEO.actH + (Math.max(n, 1) - 1) * GEO.recLine;
  const actGeom = (it: { actions?: { kind: string; label: string; cond: string }[] }, onTrans = false): ActGeom | null => {
    const acts = it.actions ?? [];
    if (!acts.length) return null;
    const hasCond = (a: { kind: string; cond: string }) => (onTrans ? !!a.cond.trim() : a.kind === 'conditional' || a.kind === 'event');
    const inCond = (a: { kind: string; cond: string }) => markOf(a, onTrans) === 'event' && hasCond(a);
    const hasC = acts.some(hasCond);
    const condPad = acts.some(inCond) ? MARK_W : 0, labPad = acts.some((a) => markOf(a, onTrans) && !inCond(a)) ? MARK_W : 0;
    // Textes longs : coupés en lignes pour que les cases ne dépassent pas `maxAct`.
    const rows0 = acts.map((a) => ({
      condLines: hasCond(a) ? wrapExpr(a.cond || '?', tw, GEO.maxAct - 14 - condPad) : [],
      labLines: wrapExpr(actText(a), tw, GEO.maxAct - 16 - labPad),
    }));
    const condW = hasC ? Math.max(28, ...rows0.map((r) => (r.condLines.length ? lineW(r.condLines) + 14 : 0))) + condPad : 0;
    const labW = Math.max(44, ...rows0.map((r) => lineW(r.labLines) + 16)) + labPad;
    const rows = rows0.map((r) => ({ ...r, h: rowH(Math.max(r.condLines.length, r.labLines.length)) }));
    return { condW, labW, w: condW + labW, labPad, rows, total: rows.reduce((t, r) => t + r.h, 0) };
  };
  const actView = (a: { kind: string; label: string; cond: string }, i: number, x: number, y: number, ag: ActGeom, onTrans: boolean): ActionView => {
    const mark = markOf(a, onTrans), cell = onTrans ? !!a.cond.trim() : a.kind === 'conditional' || a.kind === 'event';
    const row = ag.rows[i]!;
    return { i, x, y, h: row.h, condLines: row.condLines, labLines: row.labLines, condW: ag.condW, labW: ag.labW, cond: a.cond || '', text: actText(a), cell, mark, markCell: mark === 'event' && cell ? 'cond' : 'label', labPad: ag.labPad };
  };
  /** Place la pile d'actions à partir de `y` ; renvoie les vues. */
  const stack = (actions: { kind: string; label: string; cond: string }[], x: number, y: number, ag: ActGeom, onTrans: boolean): ActionView[] => {
    const out: ActionView[] = [];
    let ry = y;
    actions.forEach((a, i) => { out.push(actView(a, i, x, ry, ag, onTrans)); ry += ag.rows[i]!.h; });
    return out;
  };

  /* ---- réceptivités longues : coupées en plusieurs lignes ---- */
  const recMemo = new Map<string, { lines: ExprSegment[][]; w: number }>();
  const recOf = (it: Extract<Node, { kind: 'trans' }>): { lines: ExprSegment[][]; w: number } => {
    const key = it.recept;
    let r = recMemo.get(key);
    if (!r) {
      const lines = wrapExpr(it.recept || '?', tw, GEO.maxRecept);
      r = { lines, w: Math.max(...lines.map((l) => tw(l.map((s) => s.t).join('')))) };
      recMemo.set(key, r);
    }
    return r;
  };

  /** Commentaire d'une transition : à droite de la réceptivité, sur la même ligne. */
  const comOf = (it: Extract<Node, { kind: 'trans' }>): { lines: ExprSegment[][]; dx: number; w: number } => {
    const lines = it.comment?.trim() ? wrapExpr(it.comment, tw, GEO.maxRecept) : [];
    const dx = GEO.tick + 8 + recOf(it).w + 14;
    return { lines, dx, w: lines.length ? 14 + lineW(lines) : 0 };
  };

  /** Bas de l'équation d'une transition (ordonnée relative). */
  const eqBottom = (it: Extract<Node, { kind: 'trans' }>): number => 24 + (Math.max(recOf(it).lines.length, comOf(it).lines.length) - 1) * GEO.recLine + 8;

  /* ---- mesures ---- */
  const memo = new Map<string, Measure>();
  function mNode(it: Node): Measure {
    const hit = memo.get(it.id);
    if (hit) return hit;
    let m: Measure;
    if (it.kind === 'step') {
      const ag = actGeom(it), nameW = it.name ? tw(it.name) + 10 : 0;
      m = {
        l: Math.max(sw(it) / 2 + nameW, arrLeft(it.id)), r: Math.max(sw(it) / 2 + (ag ? GEO.actGap + ag.w : 0), arrRight(it.id)),
        h: arrTop(it.id) + Math.max(GEO.stepH, (ag?.total ?? 0) + 10), ag,
      };
    } else {
      const ag = actGeom(it, true);
      m = {
        l: Math.max(GEO.tick + 8 + tw('(' + it.num + ')'), arrLeft(it.id)),
        // L'équation d'abord, puis les actions juste en dessous (alignées sur son début).
        r: Math.max(GEO.tick + 8 + Math.max(recOf(it).w + comOf(it).w, ag ? ag.w : 0), arrRight(it.id)),
        h: arrTop(it.id) + Math.max(GEO.transH, eqBottom(it) + (ag ? 6 + ag.total + 8 : 0)), ag,
      };
    }
    memo.set(it.id, m);
    return m;
  }
  const jumpOf = new Map(g.jumps.filter((j) => contJ.get(j.from) !== j).map((j) => [j.from, j] as const));
  const seqM = new Map<string, Measure & { items: number }>();
  for (const s of seqs) {
    let l = 0, r = 0, h = 0;
    for (const it of s.items) { const m = mNode(it); l = Math.max(l, m.l); r = Math.max(r, m.r); h += m.h; }
    const j = jumpOf.get(s.id);
    if (j) { const half = Math.max(14, tw(jumpLabel(j.to)) / 2 + 4); l = Math.max(l, half); r = Math.max(r, half); }
    const itemsH = h;
    if (!s.items.length && j) { const half = Math.max(14, tw(jumpLabel(j.to)) / 2 + 4); l = r = half; h = GEO.jumpH; }
    else if (!s.items.length) { l = r = GEO.xBox / 2 + 4; h = GEO.xBox + 10; } else if (j) h += GEO.jumpH;
    seqM.set(s.id, { l, r, h, items: itemsH });
  }

  // Une source et sa cible alignée forment une colonne : la source prend l'encombrement de la cible pour que l'alignement tienne.
  for (let pass = 0; pass < contTo.size + 1; pass++) {
    for (const [t, f] of contTo) {
      const a = seqM.get(f)!, b = seqM.get(t)!;
      a.l = Math.max(a.l, b.l); a.r = Math.max(a.r, b.r);
    }
  }

  /* ---- hauteurs ---- */
  const barH = (l: HLink) => (l.op === 'and' ? GEO.bar : 0);
  const top = new Map<string, number>(), barY = new Map<string, number>();
  const bottom = (s: Seq): number => topOf(s) + seqM.get(s.id)!.h;
  function barOf(l: HLink, guard: number): number {
    const hit = barY.get(l.id);
    if (hit !== undefined) return hit;
    let y: number;
    if (l.kind === 'div') y = l.base && guard < 200 ? bottom(ix.seq.get(l.base)!) + GEO.pad : GEO.pad;
    else y = Math.max(...l.nodes.map((n) => bottom(ix.seq.get(n)!))) + GEO.pad;
    barY.set(l.id, y);
    return y;
  }
  let depth = 0;
  function topOf(s: Seq): number {
    const hit = top.get(s.id);
    if (hit !== undefined) return hit;
    let y = 0;
    const su = ix.startUse.get(s.id);
    const cf = contTo.get(s.id);
    if (cf && depth < 500) { depth++; y = bottom(ix.seq.get(cf)!) + GEO.pad; depth--; }
    else if (su && depth < 500) { depth++; y = barOf(su.link, depth) + barH(su.link) + GEO.pad; depth--; }
    else if (!su && depth < 500) {
      // Branche libre d'une convergence (ex. « X » ajouté à côté) : son pied rejoint la barre, à la hauteur de ses voisines ancrées.
      const eu = ix.endUse.get(s.id);
      if (eu && 'link' in eu && eu.role === 'node' && eu.link.kind === 'conv') {
        const anchored = eu.link.nodes.filter((n) => n !== s.id && ix.startUse.has(n)).map((n) => ix.seq.get(n)!);
        if (anchored.length) { depth++; y = Math.max(0, Math.max(...anchored.map(bottom)) - seqM.get(s.id)!.h); depth--; }
      }
    }
    top.set(s.id, y);
    return y;
  }
  for (const s of seqs) topOf(s);

  /* ---- abscisses ---- */
  const x = new Map<string, number>();
  const kidsOf = (s: Seq): Seq[] => { const e = ix.endUse.get(s.id); return e && 'link' in e && e.role === 'base' ? e.link.nodes.map((n) => ix.seq.get(n)!) : []; };
  const ext = new Map<string, { l: number; r: number }>();
  const placed = new Set<string>();
  /** Place le sous-arbre de `s` (branches de sa divergence) ; abscisses relatives à `s`. Renvoie les étendues. */
  function tree(s: Seq, at: number, guard = 0): { l: number; r: number } {
    placed.add(s.id);
    const m = seqM.get(s.id)!;
    const kids = guard < 200 ? kidsOf(s).filter((k) => !placed.has(k.id)) : [];
    if (!kids.length) { x.set(s.id, at); return { l: m.l, r: m.r }; }
    const sub = kids.map((k) => ({ k, e: treeExt(k, guard + 1) }));
    const rel: number[] = [0];
    for (let i = 1; i < sub.length; i++) rel.push(rel[i - 1]! + sub[i - 1]!.e.r + GEO.seqGap + sub[i]!.e.l);
    const mid = (rel[0]! + rel[rel.length - 1]!) / 2;
    sub.forEach((c, i) => shift(c.k, at + rel[i]! - mid - x.get(c.k.id)!));
    x.set(s.id, at);
    const lo = Math.min(m.l, mid - rel[0]! + sub[0]!.e.l), hi = Math.max(m.r, rel[rel.length - 1]! - mid + sub[sub.length - 1]!.e.r);
    return { l: lo, r: hi };
  }
  /** Étendues d'un sous-arbre placé en 0 (mémorisées). */
  function treeExt(s: Seq, guard: number): { l: number; r: number } {
    const e = tree(s, 0, guard);
    ext.set(s.id, e);
    return e;
  }
  const shiftSet = new Map<string, Seq[]>();
  function shift(s: Seq, dx: number, seen = new Set<string>()): void {
    if (seen.has(s.id)) return;
    seen.add(s.id);
    x.set(s.id, x.get(s.id)! + dx);
    for (const k of kidsOf(s)) if (x.has(k.id) && !isBase(k)) shift(k, dx, seen);
  }
  const isBase = (s: Seq) => ix.startUse.get(s.id)?.role === 'base';
  /** Séquences qui ouvrent un arbre : début libre (hors bases de convergence). */
  const freeConv = (s: Seq): boolean => {
    if (ix.startUse.has(s.id) || contTo.has(s.id)) return false;
    const eu = ix.endUse.get(s.id);
    return !!eu && 'link' in eu && eu.role === 'node' && eu.link.kind === 'conv' && eu.link.nodes.some((n) => n !== s.id && ix.startUse.has(n));
  };
  const roots = seqs.filter((s) => !freeConv(s) && !contTo.has(s.id)).filter((s) => !ix.startUse.has(s.id) || (ix.startUse.get(s.id)!.role === 'child' && !ix.startUse.get(s.id)!.link.base));
  void shiftSet;
  // Les branches d'une divergence ouverte forment un arbre fictif : on les range côte à côte.
  let cursor = 0;
  const openDivs = new Map<string, HLink>();
  for (const l of g.links) if (l.kind === 'div' && !l.base) openDivs.set(l.id, l);
  const doneRoots = new Set<string>();
  const placeRoot = (s: Seq) => {
    if (placed.has(s.id) || doneRoots.has(s.id)) return;
    doneRoots.add(s.id);
    const e = tree(s, 0);
    const at = cursor + e.l;
    shift(s, at - x.get(s.id)!);
    cursor = at + e.r + GEO.seqGap;
  };
  // Les entrées libres d'une même convergence sont rangées dans l'ordre des branches du lien, pas dans celui du document.
  const rank = (s: Seq): number => { const e = ix.endUse.get(s.id); return e && 'link' in e && e.role === 'node' && e.link.kind === 'conv' ? e.link.nodes.indexOf(s.id) : -1; };
  const linkOf = (s: Seq): string | null => { const e = ix.endUse.get(s.id); return e && 'link' in e && e.role === 'node' && e.link.kind === 'conv' ? e.link.id : null; };
  for (const s of roots) {
    const lk = linkOf(s);
    if (!lk) placeRoot(s);
    else roots.filter((r) => linkOf(r) === lk).sort((a, b) => rank(a) - rank(b)).forEach(placeRoot);
  }
  // Cible d'un renvoi tracé en trait continu : alignée sous sa source.
  const placeCont = (): boolean => {
    let any = false;
    for (const [t, f] of contTo) {
      if (placed.has(t) || !x.has(f)) continue;
      const T = ix.seq.get(t)!;
      tree(T, x.get(f)!);
      shift(T, x.get(f)! - x.get(t)!);
      any = true;
    }
    return any;
  };
  for (let round = 0; round < 6; round++) {
    placeCont();
    // Branches libres d'une convergence : posées juste à côté de leur voisine, du côté de leur rang.
    for (const s of seqs) {
      if (placed.has(s.id) || !freeConv(s)) continue;
      const lk = (ix.endUse.get(s.id) as { link: HLink }).link;
      const i = lk.nodes.indexOf(s.id), m = seqM.get(s.id)!;
      let at: number | null = null;
      for (let k = i - 1; k >= 0 && at === null; k--) { const p = ix.seq.get(lk.nodes[k]!)!; if (x.has(p.id)) at = x.get(p.id)! + seqM.get(p.id)!.r + GEO.seqGap + m.l; }
      for (let k = i + 1; k < lk.nodes.length && at === null; k++) { const p = ix.seq.get(lk.nodes[k]!)!; if (x.has(p.id)) at = x.get(p.id)! - seqM.get(p.id)!.l - GEO.seqGap - m.r; }
      // Voisines pas encore placées (elles dépendent d'une convergence amont) : on attend le tour suivant.
      if (at === null && round < 5) continue;
      tree(s, at ?? cursor);
      shift(s, (at ?? cursor) - x.get(s.id)!);
    }
    // Séquences aval de convergence : centrées sous leurs branches, avec leur propre arbre.
    const bases = seqs.filter((s) => isBase(s));
    for (let guard = 0; guard < bases.length + 5; guard++) {
      let progress = false;
      for (const b of bases) {
        if (placed.has(b.id)) continue;
        const lk = ix.startUse.get(b.id)!.link;
        const ns = lk.nodes.map((n) => ix.seq.get(n)!);
        if (!ns.every((n) => x.has(n.id))) continue;
        const at = ns.reduce((a, n) => a + x.get(n.id)!, 0) / ns.length;
        tree(b, at);
        shift(b, at - x.get(b.id)!);
        progress = true;
      }
      if (!progress) break;
    }

  }
  for (const s of seqs) if (!x.has(s.id)) { tree(s, cursor); cursor += 100; }

  /* ---- résolution des chevauchements (poussée vers la droite) puis recentrage des séquences portant une divergence ---- */
  const y0 = (s: Seq) => topOf(s) - 4, y1 = (s: Seq) => bottom(s) + 4;
  const byX = () => [...seqs].sort((a, b) => x.get(a.id)! - x.get(b.id)! || seqs.indexOf(a) - seqs.indexOf(b));
  // Un aval de convergence reste centré sous ses branches : pour l'écarter, ce sont elles qu'il faut pousser.
  const push = (s: Seq, dx: number, seen = new Set<string>()): void => {
    const su = ix.startUse.get(s.id);
    if (su?.role !== 'base') { shift(s, dx, seen); return; }
    shift(s, dx, seen);
    for (const n of su.link.nodes) if (!seen.has(n)) push(ix.seq.get(n)!, dx, seen);
  };
  for (let pass = 0; pass < 8; pass++) {
    const order = byX();
    for (let i = 0; i < order.length; i++) {
      const t = order[i]!, mt = seqM.get(t.id)!;
      let min = -Infinity;
      for (let k = 0; k < i; k++) {
        const s = order[k]!;
        if (y1(s) <= y0(t) || y1(t) <= y0(s)) continue;
        if (contTo.get(t.id) === s.id || contTo.get(s.id) === t.id) continue;
        min = Math.max(min, x.get(s.id)! + seqM.get(s.id)!.r + GEO.seqGap + mt.l);
      }
      // Une séquence qui porte une divergence entraîne son arbre : sinon le recentrage ci-dessous la ramènerait sur place.
      if (x.get(t.id)! < min) push(t, min - x.get(t.id)!);
    }
    // recentrage : base de divergence au milieu de ses branches, aval de convergence au milieu de ses branches
    for (const s of seqs) {
      const kids = kidsOf(s);
      if (kids.length && ix.startUse.get(s.id)?.role !== 'base') x.set(s.id, (x.get(kids[0]!.id)! + x.get(kids[kids.length - 1]!.id)!) / 2);
      const su = ix.startUse.get(s.id);
      if (su?.role === 'base') x.set(s.id, su.link.nodes.reduce((a, n) => a + x.get(n)!, 0) / su.link.nodes.length);
    }
  }
  const X = (s: Seq) => x.get(s.id)!;

  /* ---- dessin ---- */
  function drawNode(it: Node, cx: number, y: number): void {
    const m0 = mNode(it);
    const topPad = arrTop(it.id);
    const ay = y;
    const dx = arrDx(it.id), arrX = cx - dx;
    if (dx) {
      // Le trait existant reste continu ; le renvoi descend à côté puis le rejoint.
      const join = y + topPad - 10;
      L(cx, y, cx, y + topPad); L(arrX, y + 22, arrX, join); L(arrX, join, cx, join);
      y += topPad;
    } else if (topPad) { L(cx, y + 13, cx, y + topPad); y += topPad; }
    const m = topPad ? { ...m0, h: m0.h - topPad } : m0;
    if (it.kind === 'step') {
      const acts: ActionView[] = [];
      if (m.ag) {
        const ax = cx + sw(it) / 2 + GEO.actGap;
        acts.push(...stack(it.actions, ax, y + 20 - GEO.actH / 2, m.ag, false));
        // Le lien rejoint la première case ; sans condition, celle-ci est dans la colonne des actions (les colonnes restent alignées).
        L(cx + sw(it) / 2, y + 20, ax + (acts[0]!.cell ? 0 : m.ag.condW), y + 20);
      }
      if (m.h > GEO.stepH) L(cx, y + GEO.stepH, cx, y + m.h);
      views.push({ kind: 'step', id: it.id, x: cx, y, l: m.l, r: m.r, h: m.h, num: it.num, w: sw(it), macro: it.expansion !== undefined, task: !!it.task, role: it.role ?? null, name: it.name, initial: it.initial, acts, arrivals: arrivals(it.id), arrX, ay });
      focus.push({ id: it.id, x: cx, y: y + 20, slot: { x: cx, y: y + GEO.stepH + 11 }, slotBefore: { x: cx, y: y - 11 } });
    } else {
      L(cx, y, cx, y + m.h);
      const acts: ActionView[] = [];
      if (m.ag) {
        // Sous l'équation, alignées sur son début ; un lien en équerre les rattache au trait de la transition.
        const ax = cx + GEO.tick + 8, ry = y + eqBottom(it) + 6;
        acts.push(...stack(it.actions ?? [], ax, ry, m.ag, true));
        // Le lien part du bout du trait de la transition (jamais de l'axe), descend, puis rejoint la première case.
        const ly = ry + acts[0]!.h / 2, tx = cx + GEO.tick;
        L(tx, y + 20, tx, ly);
        L(tx, ly, ax + (acts[0]!.cell ? 0 : m.ag.condW), ly);
      }
      views.push({ kind: 'trans', id: it.id, x: cx, y, l: m.l, r: m.r, h: m.h, num: it.num, recept: it.recept, lines: recOf(it).lines, commentLines: comOf(it).lines, commentDx: comOf(it).dx, arrivals: arrivals(it.id), arrX, ay, acts });
      focus.push({ id: it.id, x: cx, y: y + 20, slot: { x: cx, y: y + 31 }, slotBefore: { x: cx, y: y - 11 } });
    }
  }
  for (const s of seqs) {
    const cx = X(s), m = seqM.get(s.id)!;
    let y = topOf(s);
    const j = jumpOf.get(s.id);
    if (!s.items.length && !j) {
      const su = ix.startUse.get(s.id), eu = ix.endUse.get(s.id);
      const through = !!su && su.role === 'child' && !!eu && 'link' in eu && eu.role === 'node';
      if (through) L(cx, y, cx, y + m.h);
      views.push({ kind: 'seq', id: s.id, x: cx, y, l: m.l, r: m.r, h: m.h, ...(through ? { through: true } : {}) });
      focus.push({ id: s.id, x: cx, y: y + 20, slot: { x: cx, y: y + 20 }, slotBefore: null });
    }
    for (const it of s.items) { drawNode(it, cx, y); y += mNode(it).h; }
    if (j) {
      L(cx, y, cx, y + 24);
      views.push({ kind: 'jump', id: j.id, x: cx, y, l: m.l, r: m.r, h: GEO.jumpH, label: jumpLabel(j.to), broken: !j.to || !ix.node.has(j.to) });
      focus.push({ id: j.id, x: cx, y: y + 16, slot: null, slotBefore: null });
    }
  }
  for (const [t, f] of contTo) {
    const F = ix.seq.get(f)!, T = ix.seq.get(t)!, j = contJ.get(f)!;
    const y1 = bottom(F), y2 = topOf(T), mid = (y1 + y2) / 2, xf = X(F), xt = X(T);
    if (Math.abs(xf - xt) < 0.5) L(xf, y1, xf, y2); else { L(xf, y1, xf, mid); L(xf, mid, xt, mid); L(xt, mid, xt, y2); }
    views.push({ kind: 'jump', id: j.id, x: xf, y: y1, l: 12, r: 12, h: y2 - y1, label: jumpLabel(j.to), broken: false, line: true });
    focus.push({ id: j.id, x: xf, y: mid, slot: null, slotBefore: null });
  }
  for (const l of g.links) {
    const by = barOf(l, 0), bh = barH(l), bys = l.op === 'and' ? [by + 1, by + bh - 1] : [by];
    const base = l.base ? ix.seq.get(l.base)! : null, ns = l.nodes.map((n) => ix.seq.get(n)!);
    const xs = [...ns.map(X), ...(base ? [X(base)] : [])];
    const mean = ns.reduce((a, n) => a + X(n), 0) / ns.length, bx = base ? X(base) : mean;
    const x1 = Math.min(...xs, bx) - GEO.ov, x2 = Math.max(...xs, bx) + GEO.ov;
    views.push({ kind: 'bar', id: l.id, link: l.kind, op: l.op, open: !base, ys: bys, x1, x2 });
    focus.push({ id: l.id, x: mean, y: by + bh / 2, slot: null, slotBefore: null });
    if (l.kind === 'div') {
      if (base) L(X(base), bottom(base), X(base), by); else L(bx, by - GEO.pad, bx, by);
      for (const n of ns) L(X(n), by + bh, X(n), topOf(n));
    } else {
      for (const n of ns) L(X(n), bottom(n), X(n), by);
      if (base) L(X(base), by + bh, X(base), topOf(base)); else L(bx, by + bh, bx, by + bh + GEO.pad);
    }
  }

  focus.sort((a, b) => a.y - b.y || a.x - b.x);
  let minX = Infinity, maxX = -Infinity, maxY = 0;
  for (const s of seqs) { const m = seqM.get(s.id)!; minX = Math.min(minX, X(s) - m.l); maxX = Math.max(maxX, X(s) + m.r); maxY = Math.max(maxY, bottom(s)); }
  for (const v of views) if (v.kind === 'bar') { minX = Math.min(minX, v.x1); maxX = Math.max(maxX, v.x2); maxY = Math.max(maxY, v.ys[v.ys.length - 1]! + GEO.pad); }
  if (!isFinite(minX)) { minX = 0; maxX = 0; }
  return { lines, views, focus, bounds: { x: minX, y: 0, w: maxX - minX, h: maxY } };
}
export type { GraphIndex };
