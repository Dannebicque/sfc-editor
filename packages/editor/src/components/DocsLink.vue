<script setup lang="ts">
import { T } from '../i18n';
</script>

<template>
  <!-- La documentation (/docs/, en français) est à côté de l'éditeur (/app/). Nouvel onglet : le travail en cours reste ouvert. -->
  <a class="linklike" href="../docs/" hreflang="fr" target="_blank" rel="noopener">{{ T('docs_link') }}<span class="sr"> {{ T('docs_newtab') }}</span></a>
</template>
