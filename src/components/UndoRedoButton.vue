<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { Redo2, Undo2 } from '@lucide/vue'
import { useEditorAction } from '../composables/useEditorAction'
import { historyAction, type HistoryStep } from '../core/history'
import TtvToolbarButton from './TtvToolbarButton.vue'

const props = defineProps<{ type: HistoryStep; editor?: Editor; label?: string }>()

const { isVisible, canRun, label, shortcut, run } = useEditorAction(() => historyAction(props.type), { editor: () => props.editor })
</script>

<template>
  <TtvToolbarButton
    v-if="isVisible"
    :disabled="!canRun"
    :aria-label="props.label ?? label"
    :title="`${props.label ?? label} (${shortcut})`"
    @click="run()"
  >
    <slot>
      <component :is="type === 'undo' ? Undo2 : Redo2" class="ttv-icon" aria-hidden="true" />
    </slot>
  </TtvToolbarButton>
</template>
