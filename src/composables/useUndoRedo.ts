import type { Editor } from '@tiptap/core'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useTiptapEditor } from '../context'
import { canRunHistory, HISTORY_LABELS, HISTORY_SHORTCUTS, runHistory, type HistoryAction } from '../core/history'
import { formatShortcut } from '../core/shortcuts'

export interface UseUndoRedoOptions {
  action: MaybeRefOrGetter<HistoryAction>
  editor?: MaybeRefOrGetter<Editor | undefined>
}

export const useUndoRedo = ({ action, editor }: UseUndoRedoOptions) => {
  const current = useTiptapEditor(editor)
  const historyAction = computed(() => toValue(action))

  return {
    editor: current,
    canRun: computed(() => !!current.value && canRunHistory(current.value, historyAction.value)),
    label: computed(() => HISTORY_LABELS[historyAction.value]),
    shortcut: computed(() => formatShortcut(HISTORY_SHORTCUTS[historyAction.value])),
    run: () => !!current.value && runHistory(current.value, historyAction.value),
  }
}
