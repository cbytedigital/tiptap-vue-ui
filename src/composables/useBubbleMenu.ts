import type { Editor } from '@tiptap/core'
import { PluginKey } from '@tiptap/pm/state'
import type { BubbleMenu } from '@tiptap/vue-3/menus'
import { onBeforeUnmount, ref, watch, type Ref } from 'vue'

type Options = NonNullable<InstanceType<typeof BubbleMenu>['$props']['options']>

export const useBubbleMenu = (editor: Ref<Editor | undefined>, key: string, show: (editor: Editor) => boolean, extra: Options = {}) => {
  // One instance per editor: Tiptap's unregisterPlugin matches keys by prefix.
  const pluginKey = new PluginKey(key)
  const bubble = ref<{ $el: HTMLElement }>()
  let unmounted = false

  // Focus inside the menu (an input, a button) keeps it open: the editor has blurred by then.
  const shouldShow = ({ editor, element }: { editor: Editor; element: HTMLElement }) =>
    editor.isEditable && (element.contains(document.activeElement) || show(editor))

  const appendTo = () => {
    const dom = editor.value!.view.dom

    return dom.closest<HTMLElement>('.ttv-root') ?? dom.parentElement!
  }

  const options: Options = {
    offset: 6,
    ...extra,
    // Getters: the plugin reads them after EditorContent has moved view.dom into its scroll container.
    get hide() {
      return { boundary: editor.value?.view.dom.parentElement ?? ('clippingAncestors' as const) }
    },
    get scrollTarget() {
      return editor.value?.view.dom.parentElement ?? window
    },
  }

  // A frame later instead of relatedTarget, which is null when a focused button is removed (Edit → form).
  const hideIfFocusLeft = () =>
    requestAnimationFrame(() => {
      const current = editor.value

      if (unmounted || !current || current.isDestroyed || bubble.value?.$el.contains(document.activeElement) || current.view.hasFocus()) {
        return
      }

      current.view.dispatch(current.state.tr.setMeta(pluginKey, 'hide'))
    })

  watch(
    editor,
    (current, _, onCleanup) => {
      current?.on('blur', hideIfFocusLeft)
      onCleanup(() => current?.off('blur', hideIfFocusLeft))
    },
    { immediate: true },
  )

  onBeforeUnmount(() => (unmounted = true))

  return { bubble, pluginKey, shouldShow, appendTo, options, hideIfFocusLeft }
}
