<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { CornerDownLeft, Pencil, Trash2 } from '@lucide/vue'
import { BubbleMenu } from '@tiptap/vue-3/menus'
import { ref, useTemplateRef, watch } from 'vue'
import { useBubbleMenu } from '../composables/useBubbleMenu'
import { useEditorAction } from '../composables/useEditorAction'
import { useColorScheme } from '../context'
import { getSelectedImage, imageAltAction, removeImageAction, shouldShowImageBubble } from '../core/image'
import { useTtvComponents } from './registry'

const props = defineProps<{ editor?: Editor }>()

const components = useTtvComponents()
const colorScheme = useColorScheme()
const { editor, isVisible, value: alt, run: setAlt } = useEditorAction(imageAltAction, { editor: () => props.editor })
const editing = ref(false)
const draft = ref('')
const input = useTemplateRef('input')
const { bubble, pluginKey, shouldShow, appendTo, options, hideIfFocusLeft } = useBubbleMenu(editor, 'ttvImageBubble', shouldShowImageBubble, {
  placement: 'bottom-start',
  // Clear of the resize handles.
  offset: 12,
  onHide: () => (editing.value = false),
})

watch(
  () => editor.value && getSelectedImage(editor.value)?.from,
  () => (editing.value = false),
)

watch(input, (element) => element?.focus())

const edit = () => {
  draft.value = alt.value ?? ''
  editing.value = true
}

const apply = () => {
  if (setAlt(draft.value)) {
    editing.value = false
  }
}

const cancel = () => {
  editor.value?.commands.focus()
  editing.value = false
}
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
    class="ttv-portal ttv-menu ttv-image-bubble"
    :data-color-scheme="colorScheme"
    @focusout="hideIfFocusLeft"
  >
    <form v-if="editing" class="ttv-link-form" @submit.prevent="apply" @keydown.esc="cancel">
      <input ref="input" v-model="draft" class="ttv-link-input" type="text" placeholder="Describe the image…" aria-label="Alt text" />
      <component :is="components.Button" type="submit" aria-label="Apply alt text" title="Apply alt text">
        <CornerDownLeft class="ttv-icon" aria-hidden="true" />
      </component>
    </form>
    <template v-else>
      <span class="ttv-image-alt" :title="alt">{{ alt || 'No alt text' }}</span>
      <component :is="components.Button" aria-label="Edit alt text" title="Edit alt text" @click="edit">
        <Pencil class="ttv-icon" aria-hidden="true" />
      </component>
      <component :is="components.Button" :aria-label="removeImageAction.label" :title="removeImageAction.label" @click="removeImageAction.run(editor)">
        <Trash2 class="ttv-icon" aria-hidden="true" />
      </component>
    </template>
  </BubbleMenu>
</template>
