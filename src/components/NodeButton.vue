<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { CornerDownLeft, List, ListOrdered, Minus, SquareCode, TextQuote } from '@lucide/vue'
import { computed } from 'vue'
import { useEditorAction } from '../composables/useEditorAction'
import { isToggleNode, nodeAction, type NodeName } from '../core/nodes'
import TtvToolbarButton from './TtvToolbarButton.vue'

const props = defineProps<{ type: NodeName; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>()

const icons = {
  blockquote: TextQuote,
  codeBlock: SquareCode,
  bulletList: List,
  orderedList: ListOrdered,
  horizontalRule: Minus,
  hardBreak: CornerDownLeft,
}

const { isVisible, isActive, canRun, label, shortcut, run } = useEditorAction(() => nodeAction(props.type), {
  editor: () => props.editor,
  hideWhenUnavailable: () => props.hideWhenUnavailable,
})
const buttonLabel = computed(() => props.label ?? label.value)
</script>

<template>
  <TtvToolbarButton
    v-if="isVisible"
    :active="isActive"
    :disabled="!canRun"
    :aria-pressed="isToggleNode(type) ? isActive : undefined"
    :aria-label="buttonLabel"
    :title="shortcut ? `${buttonLabel} (${shortcut})` : buttonLabel"
    @click="run()"
  >
    <slot>
      <component :is="icons[type]" class="ttv-icon" aria-hidden="true" />
    </slot>
  </TtvToolbarButton>
</template>
