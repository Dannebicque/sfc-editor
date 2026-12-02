<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue';

/**
 * Bouton à menu déroulant (motif « menu button » WAI-ARIA) : Entrée/Espace/↓ ouvrent, ↑/↓/Début/Fin naviguent,
 * Échap referme en rendant le focus au bouton, un clic ailleurs referme. Les entrées sont des `<button role="menuitem">` du slot.
 */
defineProps<{ label: string; title?: string; solid?: boolean; badge?: number }>();
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const items = (): HTMLButtonElement[] => [...(root.value?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [])];

function onDoc(e: Event): void { if (open.value && !root.value?.contains(e.target as Node)) close(false); }
function close(refocus: boolean): void {
  open.value = false;
  document.removeEventListener('pointerdown', onDoc);
  if (refocus) trigger.value?.focus();
}
function show(focusLast = false): void {
  open.value = true;
  document.addEventListener('pointerdown', onDoc);
  void nextTick(() => { const l = items(); (focusLast ? l[l.length - 1] : l[0])?.focus(); });
}
function toggle(): void { if (open.value) close(false); else show(); }
function onTriggerKey(e: KeyboardEvent): void {
  if (e.key === 'ArrowDown') { e.preventDefault(); show(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); show(true); }
}
function onMenuKey(e: KeyboardEvent): void {
  const l = items(), i = l.indexOf(document.activeElement as HTMLButtonElement);
  const go = (n: number) => { e.preventDefault(); l[(n + l.length) % l.length]?.focus(); };
  if (e.key === 'ArrowDown') go(i + 1);
  else if (e.key === 'ArrowUp') go(i - 1);
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(l.length - 1);
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
  else if (e.key === 'Tab') close(false);
}
/** Choisir une entrée referme le menu (le focus revient au bouton, sauf si l'action a ouvert une boîte de dialogue). */
function onMenuClick(e: Event): void { if ((e.target as HTMLElement).closest('[role="menuitem"]')) close(false); }
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDoc));
</script>

<template>
  <div ref="root" class="menubtn">
    <button ref="trigger" class="btn" :class="{ solid, on: open }" type="button" aria-haspopup="menu" :aria-expanded="open" :title="title" @click="toggle" @keydown="onTriggerKey">
      <slot name="icon" /><span class="txt">{{ label }}</span><span v-if="badge" class="badge warn" aria-hidden="true">{{ badge }}</span>
      <svg class="caret" viewBox="0 0 10 6" width="10" height="6" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m1 1 4 4 4-4" /></svg>
    </button>
    <div v-if="open" class="menu" role="menu" :aria-label="label" @keydown="onMenuKey" @click="onMenuClick"><slot /></div>
  </div>
</template>
