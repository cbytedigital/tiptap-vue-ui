import type { Editor } from '@tiptap/core'
import { computed, type MaybeRefOrGetter } from 'vue'
import { useTiptapEditor } from '../context'
import { canSetLink, getActiveLink, isLinkInSchema, setLink } from '../core/link'

export interface UseLinkOptions {
  editor?: MaybeRefOrGetter<Editor | undefined>
  hideWhenUnavailable?: boolean
}

export const useLink = ({ editor, hideWhenUnavailable = false }: UseLinkOptions = {}) => {
  const current = useTiptapEditor(editor)
  const canSet = computed(() => !!current.value && canSetLink(current.value))

  return {
    editor: current,
    canSet,
    isVisible: computed(() => !!current.value && isLinkInSchema(current.value) && (!hideWhenUnavailable || canSet.value)),
    activeLink: computed(() => current.value && getActiveLink(current.value)),
    label: computed(() => 'Link'),
    setLink: (href: string | null) => !!current.value && setLink(current.value, href),
  }
}
