import type { Editor } from '@tiptap/core'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useTiptapEditor } from '../context'
import { canSetColor, COLOR_LABELS, getActiveColor, isColorInSchema, setColor, type ColorType } from '../core/colors'

export interface UseColorOptions {
  type: MaybeRefOrGetter<ColorType>
  editor?: MaybeRefOrGetter<Editor | undefined>
  hideWhenUnavailable?: boolean
}

export const useColor = ({ type, editor, hideWhenUnavailable = false }: UseColorOptions) => {
  const current = useTiptapEditor(editor)
  const colorType = computed(() => toValue(type))
  const canSet = computed(() => !!current.value && canSetColor(current.value, colorType.value))

  return {
    editor: current,
    canSet,
    isVisible: computed(() => !!current.value && isColorInSchema(current.value, colorType.value) && (!hideWhenUnavailable || canSet.value)),
    activeColor: computed(() => current.value && getActiveColor(current.value, colorType.value)),
    label: computed(() => COLOR_LABELS[colorType.value]),
    setColor: (value: string | null) => !!current.value && setColor(current.value, colorType.value, value),
  }
}
