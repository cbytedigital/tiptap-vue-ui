<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { AlignCenter, AlignJustify, AlignLeft, AlignRight } from '@lucide/vue'
import { useEditorAction } from '../composables/useEditorAction'
import { alignAction, type TextAlignment } from '../core/textAlign'
import TtvToolbarButton from './TtvToolbarButton.vue'

const props = defineProps<{ align: TextAlignment; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>()

const icons = { left: AlignLeft, center: AlignCenter, right: AlignRight, justify: AlignJustify }

const { isVisible, isActive, canRun, label, shortcut, run } = useEditorAction(() => alignAction(props.align), {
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
      <component :is="icons[align]" class="ttv-icon" aria-hidden="true" />
    </slot>
  </TtvToolbarButton>
</template>
