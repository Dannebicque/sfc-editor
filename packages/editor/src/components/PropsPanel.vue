<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { T, keys as K } from '../i18n';
import { useProjectStore } from '../stores/project';
import { useUiStore } from '../stores/ui';
import Icon from './Icon.vue';
import AutoText from './AutoText.vue';

const project = useProjectStore();
const ui = useUiStore();
const { activeG, stats, varList } = storeToRefs(project);
const { selItem, selLink, selJump, selEmpty, selBranch, recFb, tokens, jumpTargets } = storeToRefs(ui);
const val = (e: Event) => (e.target as HTMLInputElement).value;
const checked = (e: Event) => (e.target as HTMLInputElement).checked;
</script>

<template>
  <div id="pan-props" class="panel" role="tabpanel" aria-labelledby="tab-props" @keydown.esc="ui.focusHost()">
    <template v-if="selItem && selItem.kind === 'step'">
      <h2>{{ T('d_step', { n: selItem.num }) }}</h2>
      <div class="field"><label for="f-name">{{ T('f_name') }}</label><input id="f-name" type="text" data-main-field :value="selItem.name" @input="ui.setField('name', val($event), true)" /></div>
      <div class="field"><label for="f-num">{{ T('f_num') }}</label><input id="f-num" type="text" spellcheck="false" autocomplete="off" :value="selItem.num" @input="ui.setField('num', val($event).trim(), true)" /></div>
      <div v-if="ui.citedIn.length || ui.citingActive.size" class="shared-box">
        <h3>{{ T('h_cited') }}</h3>
        <p v-if="ui.citingActive.size" class="hint">{{ T('cited_here', { n: ui.citingActive.size }) }}</p>
        <ul class="shared-list">
          <li v-for="c in ui.citedIn" :key="c.gid"><button class="btn solid" @click="ui.openG(c.gid, c.itemId)">{{ T('cited_go', { g: c.name || '?', c: c.count }) }}</button></li>
        </ul>
      </div>
      <div v-if="ui.linkedIn.length" class="shared-box">
        <h3>{{ T('h_shared') }}</h3>
        <ul class="shared-list">
          <li v-for="l in ui.linkedIn" :key="l.gid"><button class="btn solid" @click="ui.openG(l.gid, l.itemId)">{{ T('shared_go', { g: l.name || '?' }) }}</button></li>
        </ul>
      </div>
      <label class="check"><input type="checkbox" :checked="selItem.initial" @change="ui.setField('initial', checked($event))" /> {{ T('f_initial') }}</label>
      <div class="field">
        <label for="f-role">{{ T('f_role') }}</label>
        <select id="f-role" :value="selItem.role ?? ''" @change="ui.setRole(val($event))">
          <option value="">{{ T('role_none') }}</option><option value="entry">{{ T('role_entry') }}</option><option value="exit">{{ T('role_exit') }}</option>
        </select>
      </div>
      <div v-if="ui.parentsOfActive.length" class="shared-box">
        <h3>{{ T('h_expansion_of') }}</h3>
        <ul class="shared-list">
          <li v-for="p in ui.parentsOfActive" :key="p.gid + p.itemId"><button class="btn solid" @click="ui.openG(p.gid, p.itemId)">{{ T('exp_back', { n: p.num, g: p.name || '?' }) }}</button></li>
        </ul>
      </div>
      <div v-if="selItem.task && ui.taskRunnersOfSel.length" class="shared-box">
        <h3>{{ T('h_task_runners') }}</h3>
        <ul class="shared-list">
          <li v-for="r in ui.taskRunnersOfSel" :key="r.gid"><button class="btn solid" @click="ui.openG(r.gid)">{{ T('task_go', { g: r.name }) }}</button></li>
        </ul>
      </div>
      <label class="check"><input type="checkbox" :checked="!!selItem.task" @change="ui.toggleTask(checked($event))" /> {{ T('f_task') }}</label>
      <label class="check"><input type="checkbox" :checked="selItem.expansion !== undefined" @change="ui.toggleMacro(checked($event))" /> {{ T('f_macro') }}</label>
      <template v-if="selItem.expansion !== undefined">
        <div class="field">
          <label for="f-exp">{{ T('f_expansion') }}</label>
          <select id="f-exp" :value="selItem.expansion ?? ''" @change="ui.setExpansion(val($event) || null)">
            <option value="">{{ T('exp_none') }}</option>
            <option v-for="g in project.project.grafcets.filter((x) => x.id !== activeG.id)" :key="g.id" :value="g.id">{{ g.name }}</option>
          </select>
        </div>
        <div class="row">
          <button v-if="selItem.expansion === null" class="btn solid" @click="ui.makeExpansion()"><Icon n="plus" />{{ T('exp_create') }}</button>
          <button v-else class="btn solid" @click="ui.openExpansion()">{{ T('exp_open') }}</button>
        </div>
      </template>
      <template v-if="selItem.expansion === undefined">
      <h3>{{ T('h_actions') }}</h3>
      <ul v-if="selItem.actions.length" class="acts">
        <li v-for="(a, i) in selItem.actions" :key="i">
          <div class="act-h">
            <strong>{{ T('act_n', { n: i + 1 }) }}</strong>
            <span v-if="a.label" class="act-sum mono">{{ a.label }}</span>
            <button class="btn icon" :aria-label="T('act_del_aria', { n: i + 1 })" @click="ui.delAction(i)"><Icon n="trash" /></button>
          </div>
          <div class="field">
            <label :for="'act-k-' + i">{{ T('act_f_type') }}</label>
            <select :id="'act-k-' + i" :value="a.kind" @change="ui.setAction(i, 'kind', val($event))">
              <option value="continue">{{ T('act_continue') }}</option><option value="conditional">{{ T('act_conditional') }}</option>
              <option value="activation">{{ T('act_activation') }}</option><option value="deactivation">{{ T('act_deactivation') }}</option><option value="event">{{ T('act_event') }}</option>
            </select>
          </div>
          <div v-if="a.kind === 'conditional' || a.kind === 'event'" class="field">
            <label :for="'act-c-' + i">{{ T(a.kind === 'event' ? 'act_f_event' : 'act_f_cond') }}</label>
            <AutoText :id="'act-c-' + i" class="mono cond" spellcheck="false" autocomplete="off" :placeholder="T(a.kind === 'event' ? 'act_event_ph' : 'act_cond_ph')" :model-value="a.cond" @update:model-value="(v: string) => ui.setAction(i, 'cond', v)" />
          </div>
          <div class="field">
            <label :for="'act-l-' + i">{{ T('act_f_action') }}</label>
            <AutoText :id="'act-l-' + i" class="mono" spellcheck="false" autocomplete="off" :placeholder="T('act_ph')" :model-value="a.label" @update:model-value="(v: string) => ui.setAction(i, 'label', v)" />
          </div>
        </li>
      </ul>
      <p v-else class="hint">{{ T('act_none') }}</p>
      <button class="btn solid" @click="ui.addAction()"><Icon n="plus" />{{ T('act_add') }}</button>
      </template>
    </template>

    <template v-else-if="selItem && selItem.kind === 'trans'">
      <h2>{{ T('d_trans', { n: selItem.num }) }}</h2>
      <div class="field">
        <label for="f-rec">{{ T('f_recept') }}</label>
        <AutoText id="f-rec" class="mono" data-main-field spellcheck="false" autocomplete="off" aria-describedby="rec-fb" :model-value="selItem.recept" @update:model-value="(v: string) => ui.setField('recept', v, true)" />
      </div>
      <p id="rec-fb" class="fb" :class="recFb.cls"><Icon :n="recFb.cls === 'ok' ? 'check' : 'warn'" /><span>{{ recFb.msg }}</span></p>
      <div class="chips" role="group" :aria-label="T('chips_aria')">
        <button v-for="t in tokens" :key="t.v" class="chip" :title="t.t" @click="ui.addToken(t.v)">{{ t.v.trim() }}</button>
      </div>
      <p class="hint">{{ T('syntax') }} <code class="mono">.</code> {{ T('s_and') }}, <code class="mono">+</code> {{ T('s_or') }}, <code class="mono">/a</code> {{ T('s_not') }}, <code class="mono">↑a</code> {{ T('s_rise') }}, <code class="mono">X3</code> {{ T('s_step') }}, <code class="mono">t1/X2/3s</code> {{ T('s_delay') }}.</p>
      <div class="field">
        <label for="f-com">{{ T('f_comment') }}</label>
        <AutoText id="f-com" autocomplete="off" aria-describedby="com-help" :model-value="selItem.comment ?? ''" @update:model-value="(v: string) => ui.setField('comment', v, true)" />
        <p id="com-help" class="hint">{{ T('comment_help') }}</p>
      </div>
      <h3>{{ T('h_trans_actions') }}</h3>
      <p class="hint">{{ T('trans_act_help') }}</p>
      <ul v-if="selItem.actions?.length" class="acts">
        <li v-for="(a, i) in selItem.actions" :key="i">
          <div class="act-h">
            <strong>{{ T('act_n', { n: i + 1 }) }}</strong>
            <span v-if="a.label" class="act-sum mono">{{ a.label }}</span>
            <button class="btn icon" :aria-label="T('act_del_aria', { n: i + 1 })" @click="ui.delAction(i)"><Icon n="trash" /></button>
          </div>
          <div class="field">
            <label :for="'tact-c-' + i">{{ T('act_f_cond_opt') }}</label>
            <AutoText :id="'tact-c-' + i" class="mono cond" spellcheck="false" autocomplete="off" :placeholder="T('act_cond_ph')" :model-value="a.cond" @update:model-value="(v: string) => ui.setAction(i, 'cond', v)" />
          </div>
          <div class="field">
            <label :for="'tact-l-' + i">{{ T('act_f_action') }}</label>
            <AutoText :id="'tact-l-' + i" class="mono" spellcheck="false" autocomplete="off" :placeholder="T('act_ph')" :model-value="a.label" @update:model-value="(v: string) => ui.setAction(i, 'label', v)" />
          </div>
        </li>
      </ul>
      <button class="btn solid" @click="ui.addAction()"><Icon n="plus" />{{ T('act_add') }}</button>
    </template>

    <template v-else-if="selJump">
      <h2>{{ T('jump_title') }}</h2>
      <div class="field">
        <label for="f-target">{{ T('f_target') }}</label>
        <select id="f-target" data-main-field :value="selJump.to ?? ''" @change="ui.setJump(val($event))">
          <option v-if="!selJump.to" value="">{{ T('d_jump_none') }}</option>
          <option v-for="t in jumpTargets" :key="t.id" :value="t.id">{{ t.label }}</option>
        </select>
      </div>
      <p class="hint">{{ T('jump_hint') }}</p>
    </template>

    <template v-else-if="selLink">
      <h2>{{ T((selLink.kind === 'div' ? 'div_' : 'conv_') + selLink.op) }}</h2>
      <p class="hint">{{ T(selLink.op === 'or' ? 'or_hint_' + selLink.kind : 'and_hint_' + selLink.kind) }}</p>
      <dl class="kv"><dt>{{ T('branches_k') }}</dt><dd>{{ selLink.nodes.length }}</dd><dt>{{ T(selLink.kind === 'div' ? 'link_base_div' : 'link_base_conv') }}</dt><dd>{{ selLink.base ? T('link_attached') : T('link_open') }}</dd></dl>
      <div class="row"><button class="btn solid" @click="ui.addBranch(-1)"><Icon n="plus" />{{ T('branch_left') }}</button><button class="btn solid" @click="ui.addBranch(1)"><Icon n="plus" />{{ T('branch_right') }}</button></div>
      <p class="hint">{{ T('link_hint') }}</p>
    </template>

    <template v-else-if="selEmpty">
      <h2>{{ T('d_seq_empty') }}</h2>
      <p class="hint">{{ T('seq_empty_hint') }}</p>
    </template>

    <template v-else>
      <h2>{{ activeG.name }}</h2>
      <div class="field"><label for="g-name">{{ T('g_name') }}</label><input id="g-name" type="text" :value="activeG.name" @input="project.renameGrafcet(val($event))" /></div>
      <dl class="kv"><dt>{{ T('stat_steps') }}</dt><dd>{{ stats.steps }}</dd><dt>{{ T('stat_trans') }}</dt><dd>{{ stats.trans }}</dd><dt>{{ T('stat_blocks') }}</dt><dd>{{ stats.blocks }}</dd><dt>{{ T('stat_jumps') }}</dt><dd>{{ stats.jumps }}</dd></dl>
      <div class="row"><button class="btn solid" @click="ui.doRenumber()"><Icon n="reset" />{{ T('renumber') }}</button></div>
      <h3>{{ T('h_vars') }}</h3>
      <div v-if="varList.length" class="vars"><span v-for="v in varList" :key="v">{{ v }}</span></div>
      <p v-else class="hint">{{ T('vars_none') }}</p>
      <h3>{{ T('h_keyboard') }}</h3>
      <ul class="keys">
        <li><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> {{ T('key_move') }}</li>
        <li><kbd>{{ K.step }}</kbd><kbd>{{ K.trans }}</kbd> {{ T('key_insert') }}</li>
        <li><kbd>{{ K.or }}</kbd><kbd>{{ K.and }}</kbd> {{ T('key_div') }} ; <kbd>{{ T('kbd_shift') }}</kbd>+<kbd>{{ K.or }}</kbd><kbd>{{ K.and }}</kbd> {{ T('key_conv') }}</li>
        <li><kbd>{{ K.jump }}</kbd> {{ T('key_jump') }}, <kbd>{{ K.link }}</kbd> {{ T('key_link') }}</li>
        <li><kbd>{{ T('kbd_del') }}</kbd> {{ T('key_delete') }}</li>
        <li><kbd>{{ T('kbd_enter') }}</kbd> {{ T('key_edit') }}, <kbd>{{ T('kbd_esc') }}</kbd> {{ T('key_back') }}</li>
        <li><kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Y</kbd> {{ T('key_undo') }}</li>
      </ul>
    </template>

    <template v-if="selBranch && selBranch.index >= 0">
      <h3>{{ T('branch_of', { i: selBranch.index + 1, n: selBranch.count }) }}</h3>
      <div class="row">
        <button class="btn solid" @click="ui.addBranch(-1)"><Icon n="plus" />{{ T('branch_l') }}</button>
        <button class="btn solid" @click="ui.addBranch(1)"><Icon n="plus" />{{ T('branch_r') }}</button>
        <button class="btn solid danger" @click="ui.delBranch()"><Icon n="trash" />{{ T('branch_del') }}</button>
      </div>
      <div class="row">
        <button class="btn solid" :disabled="!ui.canMoveBranch(-1)" @click="ui.moveBranch(-1)">← {{ T('branch_move_l') }}</button>
        <button class="btn solid" :disabled="!ui.canMoveBranch(1)" @click="ui.moveBranch(1)">{{ T('branch_move_r') }} →</button>
      </div>
    </template>
    <div v-if="selItem || selLink || selJump || selEmpty" class="row"><button class="btn solid danger" @click="ui.removeSel()"><Icon n="trash" />{{ selLink ? T('tb_del_link') : selJump ? T('tb_del_jump') : T('del_item') }}</button></div>
  </div>
</template>
