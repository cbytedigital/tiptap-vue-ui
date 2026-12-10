<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { Bold, Code, Italic, Strikethrough, Underline } from '@lucide/vue'
import { useMark } from '../composables/useMark'
import type { Mark } from '../core/marks'
import TtvToolbarButton from './TtvToolbarButton.vue'

const props = defineProps<{ type: Mark; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>()

const icons = { bold: Bold, italic: Italic, underline: Underline, strike: Strikethrough, code: Code }

const { isVisible, isActive, canToggle, label, shortcut, toggle } = useMark({
  type: () => props.type,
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
      <component :is="icons[type]" class="ttv-icon" aria-hidden="true" />
    </slot>
  </TtvToolbarButton>
</template>
