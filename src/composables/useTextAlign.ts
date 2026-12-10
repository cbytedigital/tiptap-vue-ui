import type { Editor } from '@tiptap/core'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useTiptapEditor } from '../context'
import { formatShortcut } from '../core/shortcuts'
import {
  canSetTextAlign,
  isTextAlignActive,
  isTextAlignInSchema,
  setTextAlign,
  TEXT_ALIGN_LABELS,
  TEXT_ALIGN_SHORTCUTS,
  type TextAlignment,
} from '../core/textAlign'

export interface UseTextAlignOptions {
  align: MaybeRefOrGetter<TextAlignment>
  editor?: MaybeRefOrGetter<Editor | undefined>
  hideWhenUnavailable?: boolean
}

export const useTextAlign = ({ align, editor, hideWhenUnavailable = false }: UseTextAlignOptions) => {
  const current = useTiptapEditor(editor)
  const alignment = computed(() => toValue(align))
  const canSet = computed(() => !!current.value && canSetTextAlign(current.value, alignment.value))

  return {
    editor: current,
    canSet,
    isVisible: computed(() => !!current.value && isTextAlignInSchema(current.value) && (!hideWhenUnavailable || canSet.value)),
    isActive: computed(() => !!current.value && isTextAlignActive(current.value, alignment.value)),
    label: computed(() => TEXT_ALIGN_LABELS[alignment.value]),
    shortcut: computed(() => formatShortcut(TEXT_ALIGN_SHORTCUTS[alignment.value])),
    setAlign: () => !!current.value && setTextAlign(current.value, alignment.value),
  }
}
