<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { Redo2, Undo2 } from '@lucide/vue'
import { useUndoRedo } from '../composables/useUndoRedo'
import type { HistoryAction } from '../core/history'
import TtvToolbarButton from './TtvToolbarButton.vue'

const props = defineProps<{ action: HistoryAction; editor?: Editor; label?: string }>()

const { canRun, label, shortcut, run } = useUndoRedo({ action: () => props.action, editor: () => props.editor })
</script>

<template>
  <TtvToolbarButton
    :disabled="!canRun"
    :aria-label="props.label ?? label"
    :title="`${props.label ?? label} (${shortcut})`"
    @click="run"
  >
    <slot>
      <component :is="action === 'undo' ? Undo2 : Redo2" class="ttv-icon" aria-hidden="true" />
    </slot>
  </TtvToolbarButton>
</template>
