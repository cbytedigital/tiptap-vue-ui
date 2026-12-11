<script setup lang="ts">
import type { AnyExtension } from '@tiptap/core'
import TextAlign from '@tiptap/extension-text-align'
import { BackgroundColor, Color, FontFamily, TextStyle } from '@tiptap/extension-text-style'
import StarterKit from '@tiptap/starter-kit'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { computed, h, watch, type FunctionalComponent } from 'vue'
import { provideColorScheme, provideTiptapEditor, provideTtvComponents, type ColorScheme, type TtvComponents } from '../context'
import { isImageInSchema, type ImageUpload } from '../core/image'
import { getDisabledExtensions, getToolbarAlignments, getToolbarGroups, TOOLBAR_ITEMS, type ToolbarItem } from '../core/toolbar'
import ColorDropdownMenu from './ColorDropdownMenu.vue'
import FontFamilyDropdownMenu from './FontFamilyDropdownMenu.vue'
import HeadingDropdownMenu from './HeadingDropdownMenu.vue'
import ImageUploadButton from './ImageUploadButton.vue'
import LinkBubbleMenu from './LinkBubbleMenu.vue'
import LinkPopover from './LinkPopover.vue'
import MarkButton from './MarkButton.vue'
import NodeButton from './NodeButton.vue'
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
    toolbarItems?: ToolbarItem[]
  }>(),
  { extensions: () => [], editable: true, colorScheme: 'light', toolbarItems: () => TOOLBAR_ITEMS },
)

const model = defineModel<string>({ default: '' })

const disabled = getDisabledExtensions(props.toolbarItems)
const defaults: AnyExtension[] = [
  TextStyle,
  Color,
  BackgroundColor,
  FontFamily,
  TextAlign.configure({ types: ['heading', 'paragraph'], alignments: getToolbarAlignments(props.toolbarItems) }),
]
const bundled = defaults.filter(({ name }) => !disabled.includes(name) && !props.extensions.some((extension) => extension.name === name))

const editor = useEditor({
  content: model.value,
  editable: props.editable,
  extensions: [
    StarterKit.configure({ link: { openOnClick: false }, ...Object.fromEntries(disabled.map((name) => [name, false])) }),
    ...bundled,
    ...props.extensions,
  ],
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

const toolbar: Record<ToolbarItem, FunctionalComponent> = {
  undo: () => h(UndoRedoButton, { action: 'undo' }),
  redo: () => h(UndoRedoButton, { action: 'redo' }),
  heading: () => h(HeadingDropdownMenu),
  bulletList: () => h(NodeButton, { type: 'bulletList' }),
  orderedList: () => h(NodeButton, { type: 'orderedList' }),
  blockquote: () => h(NodeButton, { type: 'blockquote' }),
  codeBlock: () => h(NodeButton, { type: 'codeBlock' }),
  bold: () => h(MarkButton, { type: 'bold' }),
  italic: () => h(MarkButton, { type: 'italic' }),
  underline: () => h(MarkButton, { type: 'underline' }),
  strike: () => h(MarkButton, { type: 'strike' }),
  code: () => h(MarkButton, { type: 'code' }),
  link: () => h(LinkPopover),
  fontFamily: () => h(FontFamilyDropdownMenu),
  color: () => h(ColorDropdownMenu, { type: 'color' }),
  backgroundColor: () => h(ColorDropdownMenu, { type: 'backgroundColor' }),
  alignLeft: () => h(TextAlignButton, { align: 'left' }),
  alignCenter: () => h(TextAlignButton, { align: 'center' }),
  alignRight: () => h(TextAlignButton, { align: 'right' }),
  alignJustify: () => h(TextAlignButton, { align: 'justify' }),
  horizontalRule: () => h(NodeButton, { type: 'horizontalRule' }),
  hardBreak: () => h(NodeButton, { type: 'hardBreak' }),
  image: () => h(ImageUploadButton, { upload: props.uploadImage }),
}

const groups = computed(() =>
  getToolbarGroups(props.toolbarItems.filter((item) => item !== 'image' || (editor.value && isImageInSchema(editor.value)))),
)

provideTiptapEditor(editor)
provideTtvComponents(() => props.components)
provideColorScheme(() => props.colorScheme)

defineExpose({ editor })
</script>

<template>
  <div class="ttv-root" :class="ui?.root" :data-color-scheme="colorScheme">
    <slot name="toolbar" :editor="editor">
      <TtvToolbar v-if="groups.length || $slots['toolbar-end']" :class="ui?.toolbar">
        <template v-for="(group, index) in groups" :key="group.join()">
          <TtvToolbarSeparator v-if="index" />
          <TtvToolbarGroup>
            <component :is="toolbar[item]" v-for="item in group" :key="item" />
          </TtvToolbarGroup>
        </template>
        <slot name="toolbar-end" :editor="editor" />
      </TtvToolbar>
    </slot>
    <EditorContent :editor="editor" class="ttv-content" :class="ui?.content" />
    <LinkBubbleMenu v-if="toolbarItems.includes('link')" />
  </div>
</template>
