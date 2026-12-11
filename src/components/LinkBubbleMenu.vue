<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { Pencil, Unlink } from '@lucide/vue'
import { BubbleMenu } from '@tiptap/vue-3/menus'
import { computed, ref, watch } from 'vue'
import { useBubbleMenu } from '../composables/useBubbleMenu'
import { useEditorAction } from '../composables/useEditorAction'
import { useColorScheme } from '../context'
import { getLinkRange, linkAction, shouldShowLinkBubble } from '../core/link'
import LinkForm from './LinkForm.vue'
import { useTtvComponents } from './registry'

const props = defineProps<{ editor?: Editor }>()

const components = useTtvComponents()
const colorScheme = useColorScheme()
const { editor, isVisible, value: activeLink, run: setLink } = useEditorAction(linkAction, { editor: () => props.editor })
const editing = ref(false)
const { bubble, pluginKey, shouldShow, appendTo, options, hideIfFocusLeft } = useBubbleMenu(editor, 'ttvLinkBubble', shouldShowLinkBubble, {
  placement: 'bottom-start',
  onHide: () => (editing.value = false),
})

watch(
  () => editor.value && getLinkRange(editor.value)?.from,
  () => (editing.value = false),
)

const apply = (value: string | null) => {
  if (setLink(value)) {
    editing.value = false
  }
}

const cancel = () => {
  editor.value?.commands.focus()
  editing.value = false
}

const href = computed(() => activeLink.value ?? '')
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
