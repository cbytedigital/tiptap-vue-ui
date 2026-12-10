<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { TextQuote } from '@lucide/vue'
import { useBlockquote } from '../composables/useBlockquote'
import TtvToolbarButton from './TtvToolbarButton.vue'

const props = defineProps<{ editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>()

const { isVisible, isActive, canToggle, label, shortcut, toggle } = useBlockquote({
  editor: () => props.editor,
  hideWhenUnavailable: props.hideWhenUnavailable,
})
</script>

<template>
  <TtvToolbarButton
    v-if="isVisible"
    :active="isActive"
    :disabled="!canToggle"
    :aria-pressed="isActive"
    :aria-label="props.label ?? label"
    :title="`${props.label ?? label} (${shortcut})`"
    @click="toggle"
  >
    <slot>
      <TextQuote class="ttv-icon" aria-hidden="true" />
    </slot>
  </TtvToolbarButton>
</template>
