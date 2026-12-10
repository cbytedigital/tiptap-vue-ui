import type { Editor } from '@tiptap/core'
import { computed, type MaybeRefOrGetter } from 'vue'
import { useTiptapEditor } from '../context'
import { canSetFontFamily, getActiveFontFamily, isFontFamilyInSchema, setFontFamily } from '../core/fontFamily'

export interface UseFontFamilyOptions {
  editor?: MaybeRefOrGetter<Editor | undefined>
  hideWhenUnavailable?: boolean
}

export const useFontFamily = ({ editor, hideWhenUnavailable = false }: UseFontFamilyOptions = {}) => {
  const current = useTiptapEditor(editor)
  const canSet = computed(() => !!current.value && canSetFontFamily(current.value))

  return {
    editor: current,
    canSet,
    isVisible: computed(() => !!current.value && isFontFamilyInSchema(current.value) && (!hideWhenUnavailable || canSet.value)),
    activeFontFamily: computed(() => current.value && getActiveFontFamily(current.value)),
    label: computed(() => 'Font family'),
    setFontFamily: (value: string | null) => !!current.value && setFontFamily(current.value, value),
  }
}
