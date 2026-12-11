import type { ColorType } from './colors'
import type { Mark } from './marks'
import type { TextAlignment } from './textAlign'

export type ToolbarItem =
  | 'undo'
  | 'redo'
  | 'heading'
  | 'blockquote'
  | Mark
  | 'fontFamily'
  | ColorType
  | `align${Capitalize<TextAlignment>}`
  | 'image'

export const TOOLBAR_GROUPS: ToolbarItem[][] = [
  ['undo', 'redo'],
  ['heading', 'blockquote'],
  ['bold', 'italic', 'underline', 'strike', 'code'],
  ['fontFamily', 'color', 'backgroundColor'],
  ['alignLeft', 'alignCenter', 'alignRight', 'alignJustify'],
  ['image'],
]

export const TOOLBAR_ITEMS = TOOLBAR_GROUPS.flat()

/** Keeps the default order and grouping, drops hidden items and the groups left empty. */
export const getToolbarGroups = (items: readonly ToolbarItem[]) =>
  TOOLBAR_GROUPS.map((group) => group.filter((item) => items.includes(item))).filter((group) => group.length)

export const TOOLBAR_ALIGNMENTS = {
  alignLeft: 'left',
  alignCenter: 'center',
  alignRight: 'right',
  alignJustify: 'justify',
} as const satisfies Partial<Record<ToolbarItem, TextAlignment>>

/** Extensions (by name) that only exist to back these toolbar items. */
export const TOOLBAR_EXTENSIONS: Record<string, ToolbarItem[]> = {
  undoRedo: ['undo', 'redo'],
  heading: ['heading'],
  blockquote: ['blockquote'],
  bold: ['bold'],
  italic: ['italic'],
  underline: ['underline'],
  strike: ['strike'],
  code: ['code'],
  fontFamily: ['fontFamily'],
  color: ['color'],
  backgroundColor: ['backgroundColor'],
  textAlign: Object.keys(TOOLBAR_ALIGNMENTS) as ToolbarItem[],
}

/** Names of the extensions whose toolbar items are all hidden. */
export const getDisabledExtensions = (items: readonly ToolbarItem[]) =>
  Object.keys(TOOLBAR_EXTENSIONS).filter((name) => !TOOLBAR_EXTENSIONS[name]!.some((item) => items.includes(item)))

export const getToolbarAlignments = (items: readonly ToolbarItem[]): TextAlignment[] =>
  Object.entries(TOOLBAR_ALIGNMENTS).filter(([item]) => items.includes(item as ToolbarItem)).map(([, alignment]) => alignment)
