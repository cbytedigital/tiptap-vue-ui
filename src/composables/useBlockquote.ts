import type { Editor } from '@tiptap/core'
import { computed, type MaybeRefOrGetter } from 'vue'
import { useTiptapEditor } from '../context'
import { BLOCKQUOTE_SHORTCUT, canToggleBlockquote, isBlockquoteActive, isBlockquoteInSchema, toggleBlockquote } from '../core/blockquote'
import { formatShortcut } from '../core/shortcuts'

export interface UseBlockquoteOptions {
  editor?: MaybeRefOrGetter<Editor | undefined>
  hideWhenUnavailable?: boolean
}

export const useBlockquote = ({ editor, hideWhenUnavailable = false }: UseBlockquoteOptions = {}) => {
  const current = useTiptapEditor(editor)
  const canToggle = computed(() => !!current.value && canToggleBlockquote(current.value))

  return {
    editor: current,
    canToggle,
    isVisible: computed(() => !!current.value && isBlockquoteInSchema(current.value) && (!hideWhenUnavailable || canToggle.value)),
    isActive: computed(() => !!current.value && isBlockquoteActive(current.value)),
    label: computed(() => 'Blockquote'),
    shortcut: computed(() => formatShortcut(BLOCKQUOTE_SHORTCUT)),
    toggle: () => !!current.value && toggleBlockquote(current.value),
  }
}
