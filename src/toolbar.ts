import { mergeAttributes, type AnyExtension, type Attributes, type Editor, type Node } from '@tiptap/core'
import { BulletList, OrderedList } from '@tiptap/extension-list'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import TextAlign from '@tiptap/extension-text-align'
import { BackgroundColor, Color, FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style'
import type { Component } from 'vue'
import ColorDropdownMenu from './components/ColorDropdownMenu.vue'
import FontFamilyDropdownMenu from './components/FontFamilyDropdownMenu.vue'
import FontSizeDropdownMenu from './components/FontSizeDropdownMenu.vue'
import HeadingDropdownMenu from './components/HeadingDropdownMenu.vue'
import ImageUploadButton from './components/ImageUploadButton.vue'
import LinkPopover from './components/LinkPopover.vue'
import ListDropdownMenu from './components/ListDropdownMenu.vue'
import MarkButton from './components/MarkButton.vue'
import NodeButton from './components/NodeButton.vue'
import SourceButton from './components/SourceButton.vue'
import TablePopover from './components/TablePopover.vue'
import TextAlignButton from './components/TextAlignButton.vue'
import UndoRedoButton from './components/UndoRedoButton.vue'
import type { EditorAction } from './core/action'
import { colorAction, TextColorDecorations, type ColorType } from './core/colors'
import { fontFamilyAction } from './core/fontFamily'
import { fontSizeAction } from './core/fontSize'
import { headingAction } from './core/headings'
import { historyAction, type HistoryStep } from './core/history'
import { imageAction } from './core/image'
import { ImageDrop } from './core/imageDrop'
import { ResizableImage } from './core/imageResize'
import { linkAction } from './core/link'
import { LIST_STYLES, type ListName } from './core/lists'
import { markAction, type Mark } from './core/marks'
import { nodeAction, type NodeName } from './core/nodes'
import { CELL_PROPERTY_ATTRIBUTES, insertTableAction, TABLE_HTML_ATTRIBUTES } from './core/table'
import { alignAction, type TextAlignment } from './core/textAlign'

export interface ToolbarItem {
  name?: string
  component: Component
  props?: Record<string, unknown>
  isAvailable?: (editor: Editor) => boolean
  extensions?: AnyExtension[] | ((layout: ToolbarLayout) => AnyExtension[])
  starterKit?: string[]
}

export type ToolbarLayout = ToolbarItem[][]

const ALIGNMENTS: Record<string, TextAlignment> = { alignLeft: 'left', alignCenter: 'center', alignRight: 'right', alignJustify: 'justify' }

const textAlign = (layout: ToolbarLayout) => [
  TextAlign.configure({
    types: ['heading', 'paragraph'],
    alignments: layout.flat().flatMap(({ name }) => (name && ALIGNMENTS[name] ? [ALIGNMENTS[name]] : [])),
  }),
]

const history = (step: HistoryStep): ToolbarItem => ({
  name: step,
  component: UndoRedoButton,
  props: { type: step },
  isAvailable: historyAction(step).isAvailable,
  starterKit: ['undoRedo'],
})

const node = (type: NodeName, starterKit: string[] = [type]): ToolbarItem => ({
  name: type,
  component: NodeButton,
  props: { type },
  isAvailable: nodeAction(type).isAvailable,
  starterKit,
})

// A mark comes from the StarterKit, unless the item brings its own extensions for it.
const mark = (type: Mark, extensions?: AnyExtension[]): ToolbarItem => ({
  name: type,
  component: MarkButton,
  props: { type },
  isAvailable: markAction(type).isAvailable,
  ...(extensions ? { extensions } : { starterKit: [type] }),
})

// Tiptap lets text be both: a shared group keeps them apart (also with only one loaded), and the shortcuts use the action, which swaps one for the other.
const script = (type: 'subscript' | 'superscript', extension: typeof Subscript) => {
  const action = markAction(type)

  return mark(type, [
    extension.extend({
      group: 'script',
      excludes: 'script',
      addKeyboardShortcuts() {
        return { [action.shortcut]: () => action.run(this.editor) }
      },
    }),
  ])
}

const color = (type: ColorType): ToolbarItem => ({
  name: type,
  component: ColorDropdownMenu,
  props: { type },
  isAvailable: colorAction(type).isAvailable,
  extensions: type === 'color' ? [TextStyle, Color, TextColorDecorations] : [TextStyle, BackgroundColor],
})

const font = (name: string, component: Component, action: EditorAction<string | null>, extension: AnyExtension): ToolbarItem => ({
  name,
  component,
  isAvailable: action.isAvailable,
  extensions: [TextStyle, extension],
})

const align = (name: string): ToolbarItem => ({
  name,
  component: TextAlignButton,
  props: { align: ALIGNMENTS[name] },
  isAvailable: alignAction(ALIGNMENTS[name]!).isAvailable,
  extensions: textAlign,
})

const withAttributes = (extension: Node, attributes: Attributes) =>
  extension.extend({
    addAttributes() {
      return { ...this.parent?.(), ...attributes }
    },
  })

const CELL_ATTRIBUTES = { ...CELL_PROPERTY_ATTRIBUTES, ...TABLE_HTML_ATTRIBUTES.tableCell }

const LIST_PARTS = ['listItem', 'listKeymap']

const list = (type: ListName, extension: AnyExtension) => ({
  ...node(type, [type, ...LIST_PARTS]),
  component: ListDropdownMenu,
  extensions: [extension],
})

const ORDERED_LIST_STYLE_TYPES: Record<string, string> = { '1': 'decimal', a: 'lower-alpha', A: 'upper-alpha', i: 'lower-roman', I: 'upper-roman' }

// Tiptap leaves out type="1", which a nested list needs to count 1. 2. 3. instead of using its level's default.
// The style goes inline too: CSS matches `type` case-insensitively, so `ol[type='a']` can't tell a. from A.
const OrderedListWithNumbers = OrderedList.extend({
  renderHTML({ node, HTMLAttributes }) {
    const [tag, attributes, hole] = this.parent!({ node, HTMLAttributes }) as [string, Record<string, unknown>, 0]
    const { type } = node.attrs
    const styleType = ORDERED_LIST_STYLE_TYPES[type]

    return [tag, mergeAttributes(attributes, { type }, styleType ? { style: `list-style-type: ${styleType}` } : {}), hole]
  },
})

// `<ul type>` is deprecated, so the style goes in inline CSS, which also beats the stylesheet's per-level markers.
// Google Docs puts the style on the first `<li>` instead of the `<ul>`.
const toBulletStyle = (element: HTMLElement | null) =>
  LIST_STYLES.bulletList.find(({ value }) => value === element?.style.listStyleType)?.value

const BulletListWithStyles = BulletList.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      listStyleType: {
        default: null,
        parseHTML: (element) => toBulletStyle(element) ?? toBulletStyle(element.querySelector('li')) ?? null,
        renderHTML: ({ listStyleType }) => (listStyleType ? { style: `list-style-type: ${listStyleType}` } : {}),
      },
    }
  },
})

export const TOOLBAR_ITEMS = {
  undo: history('undo'),
  redo: history('redo'),
  heading: { name: 'heading', component: HeadingDropdownMenu, isAvailable: headingAction(1).isAvailable, starterKit: ['heading'] },
  bulletList: list('bulletList', BulletListWithStyles),
  orderedList: list('orderedList', OrderedListWithNumbers),
  blockquote: node('blockquote'),
  codeBlock: node('codeBlock'),
  bold: mark('bold'),
  italic: mark('italic'),
  underline: mark('underline'),
  strike: mark('strike'),
  code: mark('code'),
  subscript: script('subscript', Subscript),
  superscript: script('superscript', Superscript),
  link: { name: 'link', component: LinkPopover, isAvailable: linkAction.isAvailable, starterKit: ['link'] },
  fontFamily: font('fontFamily', FontFamilyDropdownMenu, fontFamilyAction, FontFamily),
  fontSize: font('fontSize', FontSizeDropdownMenu, fontSizeAction, FontSize),
  color: color('color'),
  backgroundColor: color('backgroundColor'),
  alignLeft: align('alignLeft'),
  alignCenter: align('alignCenter'),
  alignRight: align('alignRight'),
  alignJustify: align('alignJustify'),
  horizontalRule: node('horizontalRule'),
  hardBreak: node('hardBreak'),
  image: {
    name: 'image',
    component: ImageUploadButton,
    isAvailable: imageAction.isAvailable,
    extensions: [ResizableImage.configure({ allowBase64: true }), ImageDrop],
  },
  table: {
    name: 'table',
    component: TablePopover,
    isAvailable: insertTableAction.isAvailable,
    // Separately rather than TableKit, so an own extension of the same name replaces one.
    extensions: [
      withAttributes(Table.configure({ resizable: true }), TABLE_HTML_ATTRIBUTES.table),
      withAttributes(TableRow, TABLE_HTML_ATTRIBUTES.tableRow),
      withAttributes(TableHeader, CELL_ATTRIBUTES),
      withAttributes(TableCell, CELL_ATTRIBUTES),
    ],
  },
  source: { name: 'source', component: SourceButton },
} satisfies Record<string, ToolbarItem>

export type ToolbarItemName = keyof typeof TOOLBAR_ITEMS

export type ToolbarEntry = ToolbarItemName | ToolbarItem | Component

export type ToolbarSpec = ToolbarItemName[] | ToolbarEntry[][]

export const DEFAULT_TOOLBAR: ToolbarItemName[][] = [
  ['undo', 'redo'],
  ['heading', 'bulletList', 'orderedList', 'blockquote', 'codeBlock'],
  ['bold', 'italic', 'underline', 'strike', 'code', 'subscript', 'superscript', 'link'],
  ['fontFamily', 'fontSize', 'color', 'backgroundColor'],
  ['alignLeft', 'alignCenter', 'alignRight', 'alignJustify'],
  ['horizontalRule', 'hardBreak', 'image', 'table'],
]

// Every item name in its place, for a flat list. The default toolbar leaves out `source`: a host app adds that itself.
const ALL_ITEMS: ToolbarItemName[][] = [...DEFAULT_TOOLBAR, ['source']]

const STARTER_KIT_KEYS = [...new Set(Object.values(TOOLBAR_ITEMS).flatMap((item: ToolbarItem) => item.starterKit ?? []))]

const isNameList = (spec: ToolbarSpec): spec is ToolbarItemName[] => spec.every((entry) => typeof entry === 'string')

const toItem = (entry: ToolbarEntry): ToolbarItem =>
  typeof entry === 'string' ? TOOLBAR_ITEMS[entry] : 'component' in entry ? (entry as ToolbarItem) : { component: entry }

export const resolveToolbar = (spec: ToolbarSpec): ToolbarLayout => {
  const groups: ToolbarEntry[][] = isNameList(spec) ? ALL_ITEMS.map((group) => group.filter((name) => spec.includes(name))) : spec

  return groups.map((group) => group.map(toItem)).filter((group) => group.length)
}

export const getToolbarExtensions = (layout: ToolbarLayout) => {
  const items = layout.flat()
  const used = new Set(items.flatMap((item) => item.starterKit ?? []))
  const extensions = items.flatMap(({ extensions = [] }) => (typeof extensions === 'function' ? extensions(layout) : extensions))
  const brought = new Set(extensions.map(({ name }) => name))

  return {
    // An item that brings its own version of a StarterKit part replaces the StarterKit's.
    starterKit: Object.fromEntries(STARTER_KIT_KEYS.filter((key) => !used.has(key) || brought.has(key)).map((key) => [key, false])),
    extensions: extensions.filter((extension, index) => extensions.findIndex(({ name }) => name === extension.name) === index),
  }
}
