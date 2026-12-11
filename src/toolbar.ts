import type { AnyExtension, Editor } from '@tiptap/core'
import Image from '@tiptap/extension-image'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import TextAlign from '@tiptap/extension-text-align'
import { BackgroundColor, Color, FontFamily, TextStyle } from '@tiptap/extension-text-style'
import type { Component } from 'vue'
import ColorDropdownMenu from './components/ColorDropdownMenu.vue'
import FontFamilyDropdownMenu from './components/FontFamilyDropdownMenu.vue'
import HeadingDropdownMenu from './components/HeadingDropdownMenu.vue'
import ImageUploadButton from './components/ImageUploadButton.vue'
import LinkPopover from './components/LinkPopover.vue'
import MarkButton from './components/MarkButton.vue'
import NodeButton from './components/NodeButton.vue'
import TablePopover from './components/TablePopover.vue'
import TextAlignButton from './components/TextAlignButton.vue'
import UndoRedoButton from './components/UndoRedoButton.vue'
import { colorAction, type ColorType } from './core/colors'
import { fontFamilyAction } from './core/fontFamily'
import { headingAction } from './core/headings'
import { historyAction, type HistoryStep } from './core/history'
import { imageAction } from './core/image'
import { linkAction } from './core/link'
import { markAction, type Mark } from './core/marks'
import { nodeAction, type NodeName } from './core/nodes'
import { insertTableAction } from './core/table'
import { alignAction, type TextAlignment } from './core/textAlign'

/** A control placed in the toolbar, with the extensions it needs. */
export interface ToolbarItem {
  /** Identifies built-in items; optional for your own. */
  name?: string
  component: Component
  props?: Record<string, unknown>
  /** Hides the item while false; a group without available items disappears with its separator. */
  isAvailable?: (editor: Editor) => boolean
  /** Loaded while the item is in the layout; as a function it receives the layout, to configure them for it. */
  extensions?: AnyExtension[] | ((layout: ToolbarLayout) => AnyExtension[])
  /** StarterKit options behind the item: built-in ones that no item in the layout names are left out. */
  starterKit?: string[]
}

/** The toolbar's groups of items, in order. */
export type ToolbarLayout = ToolbarItem[][]

const ALIGNMENTS: Record<string, TextAlignment> = { alignLeft: 'left', alignCenter: 'center', alignRight: 'right', alignJustify: 'justify' }

/** One `TextAlign` for all align items, allowing only the alignments in the layout. */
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

const mark = (type: Mark): ToolbarItem => ({ name: type, component: MarkButton, props: { type }, isAvailable: markAction(type).isAvailable, starterKit: [type] })

const color = (type: ColorType): ToolbarItem => ({
  name: type,
  component: ColorDropdownMenu,
  props: { type },
  isAvailable: colorAction(type).isAvailable,
  extensions: [TextStyle, type === 'color' ? Color : BackgroundColor],
})

const align = (name: string): ToolbarItem => ({
  name,
  component: TextAlignButton,
  props: { align: ALIGNMENTS[name] },
  isAvailable: alignAction(ALIGNMENTS[name]!).isAvailable,
  extensions: textAlign,
})

const LIST_PARTS = ['listItem', 'listKeymap']

export const TOOLBAR_ITEMS = {
  undo: history('undo'),
  redo: history('redo'),
  heading: { name: 'heading', component: HeadingDropdownMenu, isAvailable: headingAction(1).isAvailable, starterKit: ['heading'] },
  bulletList: node('bulletList', ['bulletList', ...LIST_PARTS]),
  orderedList: node('orderedList', ['orderedList', ...LIST_PARTS]),
  blockquote: node('blockquote'),
  codeBlock: node('codeBlock'),
  bold: mark('bold'),
  italic: mark('italic'),
  underline: mark('underline'),
  strike: mark('strike'),
  code: mark('code'),
  link: { name: 'link', component: LinkPopover, isAvailable: linkAction.isAvailable, starterKit: ['link'] },
  fontFamily: {
    name: 'fontFamily',
    component: FontFamilyDropdownMenu,
    isAvailable: fontFamilyAction.isAvailable,
    extensions: [TextStyle, FontFamily],
  },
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
    extensions: [Image.configure({ allowBase64: true })],
  },
  table: {
    name: 'table',
    component: TablePopover,
    isAvailable: insertTableAction.isAvailable,
    // Separately rather than TableKit, so an own extension of the same name replaces one.
    extensions: [Table.configure({ resizable: true }), TableRow, TableHeader, TableCell],
  },
} satisfies Record<string, ToolbarItem>

export type ToolbarItemName = keyof typeof TOOLBAR_ITEMS

/** A built-in item by name, your own item, or a bare component (an item that is always available). */
export type ToolbarEntry = ToolbarItemName | ToolbarItem | Component

/** Groups of entries, or a flat list of built-in names that picks from the default layout. */
export type ToolbarSpec = ToolbarItemName[] | ToolbarEntry[][]

export const DEFAULT_TOOLBAR: ToolbarItemName[][] = [
  ['undo', 'redo'],
  ['heading', 'bulletList', 'orderedList', 'blockquote', 'codeBlock'],
  ['bold', 'italic', 'underline', 'strike', 'code', 'link'],
  ['fontFamily', 'color', 'backgroundColor'],
  ['alignLeft', 'alignCenter', 'alignRight', 'alignJustify'],
  ['horizontalRule', 'hardBreak', 'image', 'table'],
]

const STARTER_KIT_KEYS = [...new Set(Object.values(TOOLBAR_ITEMS).flatMap((item: ToolbarItem) => item.starterKit ?? []))]

const isNameList = (spec: ToolbarSpec): spec is ToolbarItemName[] => spec.every((entry) => typeof entry === 'string')

const toItem = (entry: ToolbarEntry): ToolbarItem =>
  typeof entry === 'string' ? TOOLBAR_ITEMS[entry] : 'component' in entry ? (entry as ToolbarItem) : { component: entry }

/** The layout for a spec: a flat list of names keeps the default order and grouping; empty groups are dropped. */
export const resolveToolbar = (spec: ToolbarSpec): ToolbarLayout => {
  const groups: ToolbarEntry[][] = isNameList(spec) ? DEFAULT_TOOLBAR.map((group) => group.filter((name) => spec.includes(name))) : spec

  return groups.map((group) => group.map(toItem)).filter((group) => group.length)
}

/** What a layout loads: StarterKit options that leave out unused built-in parts, and the items' extensions (first of a name wins). */
export const getToolbarExtensions = (layout: ToolbarLayout) => {
  const items = layout.flat()
  const used = new Set(items.flatMap((item) => item.starterKit ?? []))
  const extensions = items.flatMap(({ extensions = [] }) => (typeof extensions === 'function' ? extensions(layout) : extensions))

  return {
    starterKit: Object.fromEntries(STARTER_KIT_KEYS.filter((key) => !used.has(key)).map((key) => [key, false])),
    extensions: extensions.filter((extension, index) => extensions.findIndex(({ name }) => name === extension.name) === index),
  }
}
