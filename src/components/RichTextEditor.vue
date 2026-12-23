<script setup lang="ts">
import type { AnyExtension } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { closeHistory } from '@tiptap/pm/history'
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import {
  provideColorScheme,
  provideImageError,
  provideImageUpload,
  provideImageUploadCount,
  provideSourceView,
  provideTiptapEditor,
  provideTtvComponents,
  type ColorScheme,
  type TtvComponents,
} from '../context'
import { getEditorHTML, indentHTML, prepareHTML } from '../core/html'
import { readFileAsDataUrl, type ImageErrorHandler, type ImageUpload } from '../core/image'
import { DISCARD_PENDING_IMAGES, hasPendingImages, ImageDrop } from '../core/imageDrop'
import { DEFAULT_TOOLBAR, getToolbarExtensions, resolveToolbar, TOOLBAR_ITEMS, type ToolbarSpec } from '../toolbar'
import ImageBubbleMenu from './ImageBubbleMenu.vue'
import LinkBubbleMenu from './LinkBubbleMenu.vue'
import TableBubbleMenu from './TableBubbleMenu.vue'
import TtvToolbar from './TtvToolbar.vue'
import TtvToolbarGroup from './TtvToolbarGroup.vue'
import TtvToolbarSeparator from './TtvToolbarSeparator.vue'

export type RichTextEditorPart = 'root' | 'toolbar' | 'content'

const props = withDefaults(
  defineProps<{
    extensions?: AnyExtension[]
    editable?: boolean
    colorScheme?: ColorScheme
    components?: Partial<TtvComponents>
    ui?: Partial<Record<RichTextEditorPart, string>>
    uploadImage?: ImageUpload
    toolbar?: ToolbarSpec
    label?: string
  }>(),
  { extensions: () => [], editable: true, colorScheme: 'light', toolbar: () => DEFAULT_TOOLBAR, label: 'Rich text editor' },
)

const emit = defineEmits<{ 'image-error': [error: unknown, file: File] }>()

const model = defineModel<string>({ default: '' })

const onImageError: ImageErrorHandler = (error, file) => emit('image-error', error, file)

const layout = resolveToolbar(props.toolbar)
const loaded = getToolbarExtensions(layout)
const own = props.extensions.map(({ name }) => name)
// Keeps whitespace, such as a trailing space, so saved HTML loads back unchanged.
const parseOptions = { preserveWhitespace: 'full' } as const

const editor = useEditor({
  content: prepareHTML(model.value),
  editable: props.editable,
  parseOptions,
  editorProps: { attributes: () => ({ 'aria-label': props.label }) },
  extensions: [
    StarterKit.configure({ link: { openOnClick: false }, ...loaded.starterKit }),
    ...loaded.extensions
      .filter(({ name }) => !own.includes(name))
      .map((extension) =>
        extension === ImageDrop
          ? ImageDrop.configure({ upload: (file) => (props.uploadImage ?? readFileAsDataUrl)(file), onError: onImageError })
          : extension,
      ),
    ...props.extensions,
  ],
  onUpdate: ({ editor }) => {
    model.value = getEditorHTML(editor)
  },
})

watch(model, (value) => {
  if (editor.value && value !== getEditorHTML(editor.value)) {
    // Out of the history: undo must not bring back the document the host replaced.
    editor.value.chain().setMeta('addToHistory', false).setMeta(DISCARD_PENDING_IMAGES, true).setContent(prepareHTML(value), { emitUpdate: false, parseOptions }).run()

    if (isSourceOpen.value) loadSource()
  }
})

const isSourceOpen = ref(false)
const source = ref('')
const sourceField = useTemplateRef('sourceField')
const uploadCount = ref(0)
let appliedSource = ''

const loadSource = () => {
  appliedSource = source.value = indentHTML(getEditorHTML(editor.value!))
}

const applySource = () => {
  if (!props.editable || source.value === appliedSource) {
    return
  }

  appliedSource = source.value
  editor.value!
    .chain()
    // An undo step of its own, not merged with typing just before it.
    .command(({ tr }) => !!closeHistory(tr))
    .setContent(prepareHTML(source.value), { parseOptions })
    .run()
}

const canToggleSource = computed(
  () => isSourceOpen.value || (!!editor.value && props.editable && !uploadCount.value && !hasPendingImages(editor.value.state)),
)

const toggleSource = async () => {
  if (!canToggleSource.value) {
    return
  }

  if (isSourceOpen.value) {
    applySource()
  } else {
    loadSource()
  }

  isSourceOpen.value = !isSourceOpen.value
  await nextTick()

  if (isSourceOpen.value) {
    // Before the focus, which scrolls to the cursor: at the end otherwise.
    sourceField.value?.setSelectionRange(0, 0)
    sourceField.value?.focus()
  } else {
    editor.value?.commands.focus()
  }
}

watch(
  () => props.label,
  () => editor.value?.view.updateState(editor.value.state),
)

watch(
  () => props.editable && !isSourceOpen.value,
  (editable) => {
    const current = editor.value
    if (!current) return

    // Without an update or a transaction: either could emit a new `v-model`, such as with StarterKit's trailing paragraph.
    current.setEditable(editable, false)
    // This event makes the toolbar follow: Tiptap refreshes its reactive state on it.
    current.emit('beforeTransaction', { editor: current, transaction: current.state.tr, nextState: current.state })
  },
)

const groups = computed(() =>
  layout
    .map((group) => group.filter(({ isAvailable }) => !isAvailable || (editor.value && isAvailable(editor.value))))
    .filter((group) => group.length),
)

const items = layout.flat()
const hasLinkBubble = items.includes(TOOLBAR_ITEMS.link)
const hasImageBubble = items.includes(TOOLBAR_ITEMS.image)
const hasTableBubble = items.includes(TOOLBAR_ITEMS.table)

provideTiptapEditor(editor)
provideTtvComponents(() => props.components)
provideColorScheme(() => props.colorScheme)
provideImageUpload(() => props.uploadImage)
provideImageError(onImageError)
provideImageUploadCount(uploadCount)
provideSourceView({ isOpen: isSourceOpen, canToggle: canToggleSource, toggle: toggleSource })

defineExpose({ editor })
</script>

<template>
  <div class="ttv-root" :class="ui?.root" :data-color-scheme="colorScheme">
    <slot name="toolbar" :editor="editor">
      <TtvToolbar v-if="groups.length || $slots['toolbar-end']" :class="ui?.toolbar">
        <template v-for="(group, index) in groups" :key="index">
          <TtvToolbarSeparator v-if="index" />
          <TtvToolbarGroup>
            <component :is="item.component" v-for="(item, i) in group" :key="item.name ?? i" v-bind="item.props" />
          </TtvToolbarGroup>
        </template>
        <slot name="toolbar-end" :editor="editor" />
      </TtvToolbar>
    </slot>
    <EditorContent v-show="!isSourceOpen" :editor="editor" class="ttv-content" :class="ui?.content" />
    <!-- The host's class goes on a wrapper: isolation.css would undo it on the field itself. -->
    <div v-if="isSourceOpen" :class="ui?.content">
      <textarea
        ref="sourceField"
        v-model="source"
        class="ttv-source"
        :rows="source.split('\n').length"
        :readonly="!editable"
        :aria-label="`${label}, HTML source`"
        spellcheck="false"
        autocapitalize="off"
        autocomplete="off"
        @blur="applySource"
      />
    </div>
    <LinkBubbleMenu v-if="hasLinkBubble" />
    <ImageBubbleMenu v-if="hasImageBubble" />
    <TableBubbleMenu v-if="hasTableBubble" />
  </div>
</template>
