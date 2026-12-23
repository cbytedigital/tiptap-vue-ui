<script setup lang="ts">
import { CodeXml } from '@lucide/vue'
import { useSourceView } from '../context'
import TtvToolbarButton from './TtvToolbarButton.vue'

withDefaults(defineProps<{ label?: string }>(), { label: 'HTML source' })

const view = useSourceView()
</script>

<template>
  <TtvToolbarButton
    v-if="view"
    :active="view.isOpen.value"
    :disabled="!view.canToggle.value"
    :aria-pressed="view.isOpen.value"
    :aria-label="label"
    :title="label"
    @click="view.toggle()"
  >
    <slot>
      <CodeXml class="ttv-icon" aria-hidden="true" />
    </slot>
  </TtvToolbarButton>
</template>
