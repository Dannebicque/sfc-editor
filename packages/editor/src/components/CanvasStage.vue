<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { T, keys as K } from '../i18n';
import { useUiStore } from '../stores/ui';
import { useViewStore } from '../stores/view';
import { computed } from 'vue';
import Icon from './Icon.vue';
import { exprSegments, GEO, type ActionView } from '@grafcet/layout';

const ACT_BASE = GEO.actH - 8;
const condX = (a: ActionView): number => a.x + a.condW / 2 + (a.markCell === 'cond' && a.mark ? 8 : 0);
const labX = (a: ActionView): number => a.x + a.condW + 8 + a.labPad;

/** Pictogramme de déclenchement, dans la marge gauche de sa case : drapeau (événement), ▲ (activation), ▼ (désactivation). */
function actMark(a: ActionView): string {
  const x = a.markCell === 'cond' ? a.x : a.x + a.condW, y = a.y + (GEO.actH - 22) / 2;
  if (a.mark === 'event') return `${x + 3},${y + 11} ${x + 12},${y + 5} ${x + 12},${y + 17}`;
  // Flèches pleines : ↑ à l'activation, ↓ à la désactivation.
  if (a.mark === 'activation') return `${x + 8},${y + 4} ${x + 13},${y + 11} ${x + 9.5},${y + 11} ${x + 9.5},${y + 18} ${x + 6.5},${y + 18} ${x + 6.5},${y + 11} ${x + 3},${y + 11}`;
  return `${x + 6.5},${y + 4} ${x + 9.5},${y + 4} ${x + 9.5},${y + 11} ${x + 13},${y + 11} ${x + 8},${y + 18} ${x + 3},${y + 11} ${x + 6.5},${y + 11}`;
}
import Toolbar from './Toolbar.vue';

const ui = useUiStore();
const view = useViewStore();
const { host } = storeToRefs(view);
const { shapes, layout, gTransform, gridStyle } = storeToRefs(view);
const { sel, sim, simActive, simEnabled, simForceable, simFrozenNow, simFrozenNames, simUnresolved, slotPos, sharedNum, citingActive, pending } = storeToRefs(ui);
const keyList = computed(() => (['step', 'trans', 'or', 'and', 'jump', 'link'] as const).map((k) => K.value[k]).join(', '));
</script>

<template>
  <section class="stage" :aria-label="T('stage_aria')">
    <div
      id="canvas" ref="host" class="host" :class="{ pending: !!pending }" tabindex="0" role="application"
      :aria-label="T('canvas_aria', { k: keyList })" :style="gridStyle"
      @keydown="ui.onKey" @focus="ui.onHostFocus" @wheel.prevent="view.onWheel"
    >
      <svg class="cv" aria-hidden="true" @pointerdown="view.panStart" @pointermove="view.panMove" @pointerup="view.panEnd" @pointercancel="view.panEnd">
        <g :transform="gTransform">
          <line v-for="(l, i) in layout.lines" :key="'l' + i" class="lk" :x1="l.x1" :y1="l.y1" :x2="l.x2" :y2="l.y2" />
          <template v-for="v in shapes" :key="v.id">
            <g v-if="v.kind === 'step'" class="el" :class="{ active: simActive.has(v.id), linked: sharedNum !== null && v.num === sharedNum, cites: citingActive.has(v.id) }" @pointerdown.stop="$event.shiftKey && sim.on ? ui.simToggleStep(v.id) : ui.pick(v.id)" @dblclick.stop="v.macro && ui.openExpansion(v.id)">
              <rect class="hit" :x="v.x - v.l" :y="v.ay" :width="v.l + v.r" :height="v.h + v.y - v.ay" />
              <g v-if="v.arrivals.length" class="arrival">
                <text class="jtxt" :x="v.arrX" :y="v.ay + 11" text-anchor="middle">{{ v.arrivals.join(', ') }}</text>
                <polygon class="arrow" :points="(v.arrX - 5) + ',' + (v.ay + 13) + ' ' + (v.arrX + 5) + ',' + (v.ay + 13) + ' ' + v.arrX + ',' + (v.ay + 22)" />
              </g>
              <rect class="st-box" :x="v.x - v.w / 2" :y="v.y" :width="v.w" height="40" />
              <g v-if="v.macro" class="macro"><line :x1="v.x - v.w / 2" :x2="v.x + v.w / 2" :y1="v.y + 8" :y2="v.y + 8" /><line :x1="v.x - v.w / 2" :x2="v.x + v.w / 2" :y1="v.y + 32" :y2="v.y + 32" /></g>
              <text v-if="v.task" class="st-task" :x="v.x + v.w / 2 - 3" :y="v.y + 11" text-anchor="end">T</text>
              <rect v-if="v.initial" class="st-in" :x="v.x - v.w / 2 + 4" :y="v.y + 4" :width="v.w - 8" height="32" />
              <text class="st-num" :x="v.x" :y="v.y + 25" text-anchor="middle">{{ v.num }}</text>
              <text v-if="v.name" class="st-name" :x="v.x - v.w / 2 - 8" :y="v.y + 24" text-anchor="end">{{ v.name }}</text>
              <circle v-if="simActive.has(v.id)" class="tok" :cx="v.x" :cy="v.y + 33" r="3.4" />
              <g v-for="a in v.acts" :key="a.i">
                <rect v-if="a.cell" class="act-box act-cond" :x="a.x" :y="a.y" :width="a.condW" :height="a.h" />
                <text v-if="a.cell" class="act-txt act-cond-txt" :x="condX(a)" :y="a.y + ACT_BASE" text-anchor="middle"><tspan v-for="(ln, li) in a.condLines" :key="li" :x="condX(a)" :dy="li ? GEO.recLine : 0"><tspan v-for="(s, k) in ln" :key="k" :class="{ over: s.over }">{{ s.t }}</tspan></tspan></text>
                <rect class="act-box" :x="a.x + a.condW" :y="a.y" :width="a.labW" :height="a.h" />
                <polygon v-if="a.mark" class="act-mark" :points="actMark(a)"><title>{{ T('act_mark_' + a.mark) }}</title></polygon>
                <text class="act-txt" :x="labX(a)" :y="a.y + ACT_BASE"><tspan v-for="(ln, li) in a.labLines" :key="li" :x="labX(a)" :dy="li ? GEO.recLine : 0"><tspan v-for="(s, k) in ln" :key="k" :class="{ over: s.over }">{{ s.t }}</tspan></tspan></text>
              </g>
              <rect v-if="sel === v.id" class="ring" :x="v.x - v.w / 2 - 5" :y="v.y - 5" :width="v.w + 10" height="50" rx="5" />
            </g>
            <g v-else-if="v.kind === 'trans'" class="el" :class="{ enabled: simEnabled.has(v.id), cites: citingActive.has(v.id) }" @pointerdown.stop="ui.pick(v.id)">
              <rect class="hit" :x="v.x - v.l" :y="v.ay" :width="v.l + v.r" :height="v.h + v.y - v.ay" />
              <g v-if="v.arrivals.length" class="arrival">
                <text class="jtxt" :x="v.arrX" :y="v.ay + 11" text-anchor="middle">{{ v.arrivals.join(', ') }}</text>
                <polygon class="arrow" :points="(v.arrX - 5) + ',' + (v.ay + 13) + ' ' + (v.arrX + 5) + ',' + (v.ay + 13) + ' ' + v.arrX + ',' + (v.ay + 22)" />
              </g>
              <line class="tick" :x1="v.x - 9" :x2="v.x + 9" :y1="v.y + 20" :y2="v.y + 20" />
              <text class="tnum" :x="v.x - 17" :y="v.y + 24" text-anchor="end">({{ v.num }})</text>
              <text class="rec" :class="{ empty: !v.recept }" :x="v.x + 17" :y="v.y + 24"><tspan v-for="(ln, li) in v.lines" :key="li" :x="v.x + 17" :dy="li ? GEO.recLine : 0"><tspan v-for="(s, k) in ln" :key="k" :class="{ over: s.over }">{{ s.t }}</tspan></tspan></text>
              <text v-if="v.commentLines.length" class="rec-com" :x="v.x + v.commentDx" :y="v.y + 24"><tspan v-for="(ln, li) in v.commentLines" :key="li" :x="v.x + v.commentDx" :dy="li ? GEO.recLine : 0"><tspan v-for="(s, k) in ln" :key="k" :class="{ over: s.over }">{{ s.t }}</tspan></tspan></text>
              <g v-for="a in v.acts" :key="a.i">
                <rect v-if="a.cell" class="act-box act-cond" :x="a.x" :y="a.y" :width="a.condW" :height="a.h" />
                <text v-if="a.cell" class="act-txt act-cond-txt" :x="condX(a)" :y="a.y + ACT_BASE" text-anchor="middle"><tspan v-for="(ln, li) in a.condLines" :key="li" :x="condX(a)" :dy="li ? GEO.recLine : 0"><tspan v-for="(s, k) in ln" :key="k" :class="{ over: s.over }">{{ s.t }}</tspan></tspan></text>
                <rect class="act-box" :x="a.x + a.condW" :y="a.y" :width="a.labW" :height="a.h" />
                <polygon v-if="a.mark" class="act-mark" :points="actMark(a)"><title>{{ T('act_mark_' + a.mark) }}</title></polygon>
                <text class="act-txt" :x="labX(a)" :y="a.y + ACT_BASE"><tspan v-for="(ln, li) in a.labLines" :key="li" :x="labX(a)" :dy="li ? GEO.recLine : 0"><tspan v-for="(s, k) in ln" :key="k" :class="{ over: s.over }">{{ s.t }}</tspan></tspan></text>
              </g>
              <rect v-if="sel === v.id" class="ring" :x="v.x - 15" :y="v.y + 11" width="30" height="18" rx="4" />
            </g>
            <g v-else-if="v.kind === 'jump' && v.line" class="el" @pointerdown.stop="ui.pick(v.id)">
              <rect class="hit" :x="v.x - 12" :y="v.y" width="24" :height="v.h" />
              <circle class="jdot" :cx="v.x" :cy="v.y + v.h / 2" r="3" />
              <rect v-if="sel === v.id" class="ring" :x="v.x - 12" :y="v.y" width="24" :height="v.h" rx="5" />
            </g>
            <g v-else-if="v.kind === 'jump'" class="el" @pointerdown.stop="ui.pick(v.id)">
              <rect class="hit" :x="v.x - v.l" :y="v.y" :width="v.l + v.r" :height="v.h" />
              <polygon class="arrow" :points="(v.x - 5) + ',' + (v.y + 22) + ' ' + (v.x + 5) + ',' + (v.y + 22) + ' ' + v.x + ',' + (v.y + 31)" />
              <text class="jtxt" :class="{ broken: v.broken }" :x="v.x" :y="v.y + 43" text-anchor="middle">{{ v.label }}</text>
              <rect v-if="sel === v.id" class="ring" :x="v.x - v.l" :y="v.y + 14" :width="v.l + v.r" height="34" rx="5" />
            </g>
            <g v-else-if="v.kind === 'seq'" class="el" @pointerdown.stop="ui.pick(v.id)">
              <rect class="hit" :x="v.x - v.l" :y="v.y" :width="v.l + v.r" :height="v.h" />
              <template v-if="!v.through">
                <rect class="x-box" :x="v.x - 15" :y="v.y + 5" width="30" height="30" rx="4" />
                <text class="x-txt" :x="v.x" :y="v.y + 26" text-anchor="middle">X</text>
              </template>
              <rect v-if="sel === v.id" class="ring" :x="v.x - 20" :y="v.y" width="40" :height="v.through ? v.h : 40" rx="6" />
            </g>
            <g v-else-if="v.kind === 'bar'" class="el" :class="{ open: v.open }" @pointerdown.stop="ui.pick(v.id)">
              <rect class="hit" :x="v.x1 - 4" :y="v.ys[0]! - 9" :width="v.x2 - v.x1 + 8" :height="v.ys[v.ys.length - 1]! - v.ys[0]! + 18" />
              <line v-for="(yy, i) in v.ys" :key="i" class="bar" :x1="v.x1" :x2="v.x2" :y1="yy" :y2="yy" />
              <rect v-if="sel === v.id" class="ring" :x="v.x1 - 5" :y="v.ys[0]! - 8" :width="v.x2 - v.x1 + 10" :height="v.ys[v.ys.length - 1]! - v.ys[0]! + 16" rx="5" />
            </g>
          </template>
          <g v-if="slotPos" class="slot" :transform="'translate(' + slotPos.x + ',' + slotPos.y + ')'"><circle r="8.5" /><path d="M-3.6 0H3.6M0 -3.6V3.6" /></g>
        </g>
      </svg>
      <div id="kbd-hint" class="cues">
        <span><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> {{ T('cue_nav') }}</span>
        <span><kbd>{{ K.step }}</kbd><kbd>{{ K.trans }}</kbd><kbd>{{ K.or }}</kbd><kbd>{{ K.and }}</kbd><kbd>{{ K.jump }}</kbd><kbd>{{ K.link }}</kbd> {{ T('cue_ins') }}</span>
        <span><kbd>{{ T('kbd_shift') }}</kbd>+<kbd>…</kbd> {{ T('cue_shift') }}</span>
        <span><kbd>{{ T('kbd_del') }}</kbd> {{ T('cue_del') }}</span><span><kbd>{{ T('kbd_enter') }}</kbd> {{ T('cue_props') }}</span>
      </div>
    </div>

    <Toolbar />
    <div v-if="sim.on" class="simbar">
      <p><b>{{ T('sim') }}</b>{{ T('colon') }}{{ T('sim_help') }} {{ T('sim_force_help') }}</p>
      <button class="btn solid" @click="ui.simReset()"><Icon n="reset" />{{ T('sim_reset') }}</button>
      <p v-if="simFrozenNames.length" class="simnote" role="status">{{ T('sim_frozen', { g: simFrozenNames.join(', ') }) }}</p>
      <p v-if="simUnresolved.length" class="simnote warn">{{ T('sim_unresolved', { a: simUnresolved.join(', ') }) }}</p>
      <div class="simforce" role="group" :aria-label="T('sim_force')">
        <span class="tb-title">{{ T('sim_force') }}</span>
        <button class="btn solid" :disabled="!simForceable" :title="T('sim_force_init_hint')" @click="ui.simForce({ kind: 'init' })"><code>{INIT}</code></button>
        <button class="btn solid" :disabled="!simForceable" :title="T('sim_force_empty_hint')" @click="ui.simForce({ kind: 'empty' })"><code>{}</code></button>
        <button class="btn solid" :disabled="!simForceable" :aria-pressed="simFrozenNow" :title="T('sim_force_freeze_hint')" @click="ui.simForce({ kind: simFrozenNow ? 'release' : 'freeze' })"><code>{*}</code></button>
      </div>
    </div>
  </section>
</template>
