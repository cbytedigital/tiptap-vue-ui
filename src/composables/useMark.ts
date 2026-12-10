import type { Editor } from '@tiptap/core'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useTiptapEditor } from '../context'
import { canToggleMark, isMarkActive, isMarkInSchema, MARK_LABELS, MARK_SHORTCUTS, toggleMark, type Mark } from '../core/marks'
import { formatShortcut } from '../core/shortcuts'

export interface UseMarkOptions {
  type: MaybeRefOrGetter<Mark>
  editor?: MaybeRefOrGetter<Editor | undefined>
  hideWhenUnavailable?: boolean
}

export const useMark = ({ type, editor, hideWhenUnavailable = false }: UseMarkOptions) => {
  const current = useTiptapEditor(editor)
  const mark = computed(() => toValue(type))
  const canToggle = computed(() => !!current.value && canToggleMark(current.value, mark.value))

  return {
    editor: current,
    canToggle,
    isVisible: computed(() => !!current.value && isMarkInSchema(current.value, mark.value) && (!hideWhenUnavailable || canToggle.value)),
    isActive: computed(() => !!current.value && isMarkActive(current.value, mark.value)),
    label: computed(() => MARK_LABELS[mark.value]),
    shortcut: computed(() => formatShortcut(MARK_SHORTCUTS[mark.value])),
    toggle: () => !!current.value && toggleMark(current.value, mark.value),
  }
}
