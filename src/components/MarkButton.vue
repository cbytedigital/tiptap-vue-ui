<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { Bold, Code, Italic, Strikethrough, Subscript, Superscript, Underline } from '@lucide/vue'
import { useEditorAction } from '../composables/useEditorAction'
import { markAction, type Mark } from '../core/marks'
import TtvToolbarButton from './TtvToolbarButton.vue'

const props = defineProps<{ type: Mark; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>()

const icons = { bold: Bold, italic: Italic, underline: Underline, strike: Strikethrough, code: Code, subscript: Subscript, superscript: Superscript }

const { isVisible, isActive, canRun, label, shortcut, run } = useEditorAction(() => markAction(props.type), {
  editor: () => props.editor,
  hideWhenUnavailable: () => props.hideWhenUnavailable,
})
</script>

<template>
  <TtvToolbarButton
    v-if="isVisible"
    :active="isActive"
    :disabled="!canRun"
    :aria-pressed="isActive"
    :aria-label="props.label ?? label"
    :title="`${props.label ?? label} (${shortcut})`"
    @click="run()"
  >
    <slot>
      <component :is="icons[type]" class="ttv-icon" aria-hidden="true" />
    </slot>
  </TtvToolbarButton>
</template>
