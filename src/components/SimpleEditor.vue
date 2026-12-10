<script setup lang="ts">
import type { AnyExtension } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { watch } from 'vue'
import { provideColorScheme, provideTiptapEditor, provideTtvComponents, type ColorScheme, type TtvComponents } from '../context'
import type { Mark } from '../core/marks'
import HeadingDropdownMenu from './HeadingDropdownMenu.vue'
import MarkButton from './MarkButton.vue'
import TtvToolbar from './TtvToolbar.vue'
import TtvToolbarGroup from './TtvToolbarGroup.vue'
import TtvToolbarSeparator from './TtvToolbarSeparator.vue'
import UndoRedoButton from './UndoRedoButton.vue'

export type SimpleEditorPart = 'root' | 'toolbar' | 'content'

const props = withDefaults(
  defineProps<{
    extensions?: AnyExtension[]
    editable?: boolean
    colorScheme?: ColorScheme
    components?: Partial<TtvComponents>
    ui?: Partial<Record<SimpleEditorPart, string>>
  }>(),
  { extensions: () => [], editable: true, colorScheme: 'light' },
)

const model = defineModel<string>({ default: '' })

const marks: Mark[] = ['bold', 'italic', 'underline', 'strike', 'code']

const editor = useEditor({
  content: model.value,
  editable: props.editable,
  extensions: [StarterKit.configure({ link: { openOnClick: false } }), ...props.extensions],
  onUpdate: ({ editor }) => {
    model.value = editor.getHTML()
  },
})

watch(model, (value) => {
  if (editor.value && value !== editor.value.getHTML()) {
    editor.value.commands.setContent(value, { emitUpdate: false })
  }
})

watch(
  () => props.editable,
  (editable) => editor.value?.setEditable(editable),
)

provideTiptapEditor(editor)
provideTtvComponents(() => props.components)
provideColorScheme(() => props.colorScheme)

defineExpose({ editor })
</script>

<template>
  <div class="ttv-root" :class="ui?.root" :data-color-scheme="colorScheme">
    <slot name="toolbar" :editor="editor">
      <TtvToolbar :class="ui?.toolbar">
        <TtvToolbarGroup>
          <UndoRedoButton action="undo" />
          <UndoRedoButton action="redo" />
        </TtvToolbarGroup>
        <TtvToolbarSeparator />
        <TtvToolbarGroup>
          <HeadingDropdownMenu />
        </TtvToolbarGroup>
        <TtvToolbarSeparator />
        <TtvToolbarGroup>
          <MarkButton v-for="mark in marks" :key="mark" :type="mark" />
        </TtvToolbarGroup>
        <slot name="toolbar-end" :editor="editor" />
      </TtvToolbar>
    </slot>
    <EditorContent :editor="editor" class="ttv-content" :class="ui?.content" />
  </div>
</template>
