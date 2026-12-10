<script setup lang="ts">
import type { AnyExtension } from '@tiptap/core'
import TextAlign from '@tiptap/extension-text-align'
import { BackgroundColor, Color, FontFamily, TextStyle } from '@tiptap/extension-text-style'
import StarterKit from '@tiptap/starter-kit'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { watch } from 'vue'
import { provideColorScheme, provideTiptapEditor, provideTtvComponents, type ColorScheme, type TtvComponents } from '../context'
import type { ColorType } from '../core/colors'
import { isImageInSchema, type ImageUpload } from '../core/image'
import type { Mark } from '../core/marks'
import type { TextAlignment } from '../core/textAlign'
import BlockquoteButton from './BlockquoteButton.vue'
import ColorDropdownMenu from './ColorDropdownMenu.vue'
import FontFamilyDropdownMenu from './FontFamilyDropdownMenu.vue'
import HeadingDropdownMenu from './HeadingDropdownMenu.vue'
import ImageUploadButton from './ImageUploadButton.vue'
import MarkButton from './MarkButton.vue'
import TextAlignButton from './TextAlignButton.vue'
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
    uploadImage?: ImageUpload
  }>(),
  { extensions: () => [], editable: true, colorScheme: 'light' },
)

const model = defineModel<string>({ default: '' })

const marks: Mark[] = ['bold', 'italic', 'underline', 'strike', 'code']
const colors: ColorType[] = ['color', 'backgroundColor']
const alignments: TextAlignment[] = ['left', 'center', 'right', 'justify']
const defaults: AnyExtension[] = [TextStyle, Color, BackgroundColor, FontFamily, TextAlign.configure({ types: ['heading', 'paragraph'] })]
const bundled = defaults.filter(({ name }) => !props.extensions.some((extension) => extension.name === name))

const editor = useEditor({
  content: model.value,
  editable: props.editable,
  extensions: [StarterKit.configure({ link: { openOnClick: false } }), ...bundled, ...props.extensions],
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
          <BlockquoteButton />
        </TtvToolbarGroup>
        <TtvToolbarSeparator />
        <TtvToolbarGroup>
          <MarkButton v-for="mark in marks" :key="mark" :type="mark" />
        </TtvToolbarGroup>
        <TtvToolbarSeparator />
        <TtvToolbarGroup>
          <FontFamilyDropdownMenu />
          <ColorDropdownMenu v-for="type in colors" :key="type" :type="type" />
        </TtvToolbarGroup>
        <TtvToolbarSeparator />
        <TtvToolbarGroup>
          <TextAlignButton v-for="align in alignments" :key="align" :align="align" />
        </TtvToolbarGroup>
        <template v-if="editor && isImageInSchema(editor)">
          <TtvToolbarSeparator />
          <TtvToolbarGroup>
            <ImageUploadButton :upload="uploadImage" />
          </TtvToolbarGroup>
        </template>
        <slot name="toolbar-end" :editor="editor" />
      </TtvToolbar>
    </slot>
    <EditorContent :editor="editor" class="ttv-content" :class="ui?.content" />
  </div>
</template>
