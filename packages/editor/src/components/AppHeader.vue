<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { T, lang } from '../i18n';
import { useProjectStore } from '../stores/project';
import { useUiStore } from '../stores/ui';
import { useViewStore } from '../stores/view';
import { useAccountStore } from '../stores/account';
import { useClassesStore } from '../stores/classes';
import Icon from './Icon.vue';
import MenuButton from './MenuButton.vue';

const project = useProjectStore();
const ui = useUiStore();
const view = useViewStore();
const account = useAccountStore();
const classes = useClassesStore();
const { past, future } = storeToRefs(project);
const { sim, theme, themeLabel } = storeToRefs(ui);
</script>

<template>
  <header class="topbar">
    <div class="brand">
      <span class="logo" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="1.5" width="6" height="4" /><path d="M8 5.5v2.2M5.8 7.7h4.4M8 7.7v1.6" /><rect x="5" y="9.3" width="6" height="4" /></svg></span>
      <h1>{{ T('app_title') }}</h1><span class="tag">{{ T('proto') }}</span>
    </div>
    <div class="tools" role="toolbar" :aria-label="T('hist_label')">
      <button class="btn icon" :disabled="!past.length" :title="T('undo_t')" @click="project.undo()"><Icon n="undo" /><span class="sr">{{ T('undo') }}</span></button>
      <button class="btn icon" :disabled="!future.length" :title="T('redo_t')" @click="project.redo()"><Icon n="redo" /><span class="sr">{{ T('redo') }}</span></button>
    </div>
    <div class="tools" role="toolbar" :aria-label="T('view_label')">
      <button class="btn icon" :title="T('zoom_out_t')" @click="view.zoomBy(1 / 1.2)"><Icon n="zout" /><span class="sr">{{ T('zoom_out') }}</span></button>
      <span class="zlevel" aria-live="off">{{ Math.round(view.view.z * 100) }} %</span>
      <button class="btn icon" :title="T('zoom_in_t')" @click="view.zoomBy(1.2)"><Icon n="zin" /><span class="sr">{{ T('zoom_in') }}</span></button>
      <button class="btn icon" :title="T('fit_t')" @click="view.fit(true)"><Icon n="fit" /><span class="sr">{{ T('fit') }}</span></button>
    </div>
    <div class="spacer"></div>
    <MenuButton :label="T('menu_file')" :title="T('menu_file_t')" solid>
      <template #icon><Icon n="copy" /></template>
      <button class="mitem" role="menuitem" type="button" :disabled="project.online || project.readOnly" :title="T('new_blank_t')" @click="ui.newProject()"><Icon n="plus" />{{ T('new_blank') }}</button>
      <hr role="separator" />
      <button class="mitem" role="menuitem" type="button" :title="T('nav_import_t')" @click="ui.dataDialog = 'import'"><Icon n="upload" />{{ T('nav_import') }}</button>
      <button class="mitem" role="menuitem" type="button" :title="T('nav_export_t')" @click="ui.dataDialog = 'export'"><Icon n="download" />{{ T('nav_export') }}</button>
      <button class="mitem" role="menuitem" type="button" :title="T('nav_share_t')" @click="ui.dataView = 'share'; ui.dataDialog = 'export'"><Icon n="share" />{{ T('nav_share') }}</button>
    </MenuButton>
    <button class="btn solid" :class="{ on: sim.on }" :aria-pressed="sim.on" @click="ui.toggleSim()"><Icon :n="sim.on ? 'stop' : 'play'" /><span class="txt">{{ sim.on ? T('sim_stop') : T('sim') }}</span></button>
    <template v-if="account.enabled && account.ready">
      <MenuButton v-if="account.user" :label="account.user.name" :title="T('menu_account_t')" :badge="account.invitations.length + account.classInvitations.length" solid>
        <button class="mitem" role="menuitem" type="button" :title="T('acc_projects_t')" @click="account.open('projects')">{{ T('acc_projects') }}<span v-if="account.invitations.length" class="badge warn" aria-hidden="true">{{ account.invitations.length }}</span></button>
        <button v-if="classes.visible" class="mitem" role="menuitem" type="button" :title="T('cls_btn_t')" @click="account.open('classes')">{{ T('cls_btn') }}<span v-if="account.classInvitations.length" class="badge warn" aria-hidden="true">{{ account.classInvitations.length }}</span></button>
        <button class="mitem" role="menuitem" type="button" :title="T('acc_user_t', { x: account.user.name })" @click="account.open('account')">{{ T('acc_account') }}</button>
      </MenuButton>
      <button v-else class="btn solid" type="button" :title="T('acc_signin_t')" @click="account.open('auth', 'login')"><span class="txt">{{ T('acc_signin') }}</span></button>
    </template>
    <button class="btn icon" type="button" :title="T('sym_btn_t')" @click="ui.symbolsOpen = true"><Icon n="help" /><span class="sr">{{ T('sym_btn') }}</span></button>
    <div class="seg langseg" role="group" :aria-label="T('lang_label')">
      <button type="button" lang="fr" title="Français" :aria-pressed="lang === 'fr'" @click="ui.setLang('fr')">FR</button>
      <button type="button" lang="en" title="English" :aria-pressed="lang === 'en'" @click="ui.setLang('en')">EN</button>
    </div>
    <button class="btn icon" :title="T('theme', { v: themeLabel })" @click="ui.cycleTheme()"><Icon :n="theme === 'auto' ? 'auto' : theme === 'dark' ? 'moon' : 'sun'" /><span class="sr">{{ T('theme', { v: themeLabel }) }}</span></button>
  </header>
</template>
