import type { Editor } from '@tiptap/core'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useTiptapEditor } from '../context'
import type { EditorAction } from '../core/action'
import { formatShortcut } from '../core/shortcuts'

export interface UseEditorActionOptions {
  /** Defaults to the editor provided by `SimpleEditor` or `provideTiptapEditor`. */
  editor?: MaybeRefOrGetter<Editor | undefined>
  /** Also hides the control while the action cannot run, instead of only when it is unavailable. */
  hideWhenUnavailable?: MaybeRefOrGetter<boolean | undefined>
}

/** Reactive state of an action in the current editor; everything is inert until the editor exists. */
export const useEditorAction = <T = void>(action: MaybeRefOrGetter<EditorAction<T>>, { editor, hideWhenUnavailable }: UseEditorActionOptions = {}) => {
  const current = useTiptapEditor(editor)
  const resolved = computed(() => toValue(action))
  const read = <R>(get: (editor: Editor) => R, fallback: R) => (current.value ? get(current.value) : fallback)
  const canRun = computed(() => read(resolved.value.canRun, false))

  return {
    editor: current,
    canRun,
    isVisible: computed(() => read(resolved.value.isAvailable, false) && (!toValue(hideWhenUnavailable) || canRun.value)),
    isActive: computed(() => read(resolved.value.isActive, false)),
    value: computed(() => read(resolved.value.getValue, undefined)),
    label: computed(() => resolved.value.label),
    shortcut: computed(() => resolved.value.shortcut && formatShortcut(resolved.value.shortcut)),
    run: (value: T) => read((editor) => resolved.value.run(editor, value), false),
  }
}
