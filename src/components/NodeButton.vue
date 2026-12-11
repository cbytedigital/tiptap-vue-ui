<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { CornerDownLeft, List, ListOrdered, Minus, SquareCode, TextQuote } from '@lucide/vue'
import { computed } from 'vue'
import { useNode } from '../composables/useNode'
import type { NodeName } from '../core/nodes'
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

const { isVisible, isToggle, isActive, canApply, label, shortcut, apply } = useNode({
  type: () => props.type,
  editor: () => props.editor,
  hideWhenUnavailable: props.hideWhenUnavailable,
})
const buttonLabel = computed(() => props.label ?? label.value)
</script>

<template>
  <TtvToolbarButton
    v-if="isVisible"
    :active="isActive"
    :disabled="!canApply"
    :aria-pressed="isToggle ? isActive : undefined"
    :aria-label="buttonLabel"
    :title="shortcut ? `${buttonLabel} (${shortcut})` : buttonLabel"
    @click="apply"
  >
    <slot>
      <component :is="icons[type]" class="ttv-icon" aria-hidden="true" />
    </slot>
  </TtvToolbarButton>
</template>
