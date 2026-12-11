<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { Pencil, Unlink } from '@lucide/vue'
import { PluginKey } from '@tiptap/pm/state'
import { BubbleMenu } from '@tiptap/vue-3/menus'
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import { useEditorAction } from '../composables/useEditorAction'
import { useColorScheme } from '../context'
import { getLinkRange, linkAction, shouldShowLinkBubble } from '../core/link'
import LinkForm from './LinkForm.vue'
import { useTtvComponents } from './registry'

const props = defineProps<{ editor?: Editor }>()

const components = useTtvComponents()
const colorScheme = useColorScheme()
const { editor, isVisible, value: activeLink, run: setLink } = useEditorAction(linkAction, { editor: () => props.editor })

// One instance per editor: Tiptap's unregisterPlugin matches keys by prefix.
const pluginKey = new PluginKey('ttvLinkBubble')
const editing = ref(false)

// Back to the preview whenever the cursor moves into a different link.
watch(
  () => editor.value && getLinkRange(editor.value)?.from,
  () => (editing.value = false),
)

// Focus inside the menu (the edit input, a button) keeps it open: the editor has blurred by then.
const shouldShow = ({ editor, element }: { editor: Editor; element: HTMLElement }) =>
  element.contains(document.activeElement) || shouldShowLinkBubble(editor)

// Inside SimpleEditor: in .ttv-root (tokens, colour scheme) but outside .ttv-content (no content typography).
const appendTo = () => {
  const dom = editor.value!.view.dom

  return dom.closest<HTMLElement>('.ttv-root') ?? dom.parentElement!
}

const options = {
  placement: 'bottom-start' as const,
  offset: 6,
  // Getters: the plugin copies these when it registers, after EditorContent has moved view.dom into its container.
  // Hide while the link is scrolled out of the content container, instead of floating over the sticky toolbar
  // (without a boundary floating-ui only checks the viewport: the plugin's virtual reference has no context element).
  get hide() {
    return { boundary: editor.value?.view.dom.parentElement ?? ('clippingAncestors' as const) }
  },
  // The bubble sits outside the content's scroll container, so follow that container's scrolling.
  get scrollTarget() {
    return editor.value?.view.dom.parentElement ?? window
  },
  onHide: () => (editing.value = false),
}

const apply = (value: string | null) => {
  // setLink focuses the editor before we leave edit mode; a refused url keeps the form open.
  if (setLink(value)) {
    editing.value = false
  }
}

const cancel = () => {
  editor.value?.commands.focus()
  editing.value = false
}

const href = computed(() => activeLink.value ?? '')

const bubble = useTemplateRef<{ $el: HTMLElement }>('bubble')
let unmounted = false

/**
 * Hides the bubble once focus has settled outside both menu and editor. Checked a frame later instead of from
 * `relatedTarget`, which is null when a focused button is removed (Edit → form, form → preview).
 */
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
</script>

<template>
  <BubbleMenu
    v-if="editor && isVisible"
    ref="bubble"
    :editor="editor"
    :plugin-key="pluginKey"
    :should-show="shouldShow"
    :append-to="appendTo"
    :options="options"
    class="ttv-portal ttv-menu ttv-link-bubble"
    :data-color-scheme="colorScheme"
    @focusout="hideIfFocusLeft"
  >
    <LinkForm v-if="editing" :href="href" autofocus @apply="apply" @cancel="cancel" />
    <template v-else>
      <a class="ttv-link-href" :href="href" target="_blank" rel="noopener noreferrer" :title="href">{{ href }}</a>
      <component :is="components.Button" aria-label="Edit link" title="Edit link" @click="editing = true">
        <Pencil class="ttv-icon" aria-hidden="true" />
      </component>
      <component :is="components.Button" aria-label="Remove link" title="Remove link" @click="setLink(null)">
        <Unlink class="ttv-icon" aria-hidden="true" />
      </component>
    </template>
  </BubbleMenu>
</template>
