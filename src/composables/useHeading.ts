import type { Editor } from '@tiptap/core'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useTiptapEditor } from '../context'
import { canToggleHeading, isHeadingActive, isHeadingInSchema, toggleHeading, type HeadingLevel } from '../core/headings'
import { formatShortcut } from '../core/shortcuts'

export interface UseHeadingOptions {
  level: MaybeRefOrGetter<HeadingLevel>
  editor?: MaybeRefOrGetter<Editor | undefined>
}

export const useHeading = ({ level, editor }: UseHeadingOptions) => {
  const current = useTiptapEditor(editor)
  const headingLevel = computed(() => toValue(level))

  return {
    editor: current,
    isVisible: computed(() => !!current.value && isHeadingInSchema(current.value)),
    canToggle: computed(() => !!current.value && canToggleHeading(current.value, headingLevel.value)),
    isActive: computed(() => !!current.value && isHeadingActive(current.value, headingLevel.value)),
    label: computed(() => `Heading ${headingLevel.value}`),
    shortcut: computed(() => formatShortcut(`Mod-Alt-${headingLevel.value}`)),
    toggle: () => !!current.value && toggleHeading(current.value, headingLevel.value),
  }
}
