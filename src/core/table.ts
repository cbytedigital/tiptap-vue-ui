import { findParentNode, getStyleProperty, type Attributes, type Editor } from '@tiptap/core'
import type {} from '@tiptap/extension-table'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import type { EditorState } from '@tiptap/pm/state'
import { CellSelection, isInTable, selectedRect, selectionCell } from '@tiptap/pm/tables'
import { defineAction } from './action'

export interface TableSize {
  rows: number
  cols: number
}

const isAvailable = (editor: Editor) => !!editor.schema.nodes.table

export const insertTableAction = defineAction<TableSize>({
  label: 'Insert table',
  isAvailable,
  can: (editor) => !editor.isActive('table') && editor.can().insertTable(),
  run: (editor, size) => editor.chain().focus().insertTable({ ...size, withHeaderRow: true }).run(),
})

type TableCommand =
  | 'addRowBefore'
  | 'addRowAfter'
  | 'deleteRow'
  | 'addColumnBefore'
  | 'addColumnAfter'
  | 'deleteColumn'
  | 'mergeOrSplit'
  | 'deleteTable'

const tableAction = (label: string, command: TableCommand, can = (editor: Editor) => editor.can()[command]()) =>
  defineAction({ label, isAvailable, can, run: (editor) => editor.chain().focus()[command]().run() })

// Tiptap's can() allows deleting every row or column, which then does nothing.
const leavesSome = (command: 'deleteRow' | 'deleteColumn') => (editor: Editor) => {
  if (!editor.can()[command]()) return false

  const { map, top, bottom, left, right } = selectedRect(editor.state)

  return command === 'deleteRow' ? bottom - top < map.height : right - left < map.width
}

export const addRowBeforeAction = tableAction('Add row above', 'addRowBefore')
export const addRowAfterAction = tableAction('Add row below', 'addRowAfter')
export const deleteRowAction = tableAction('Delete row', 'deleteRow', leavesSome('deleteRow'))
export const addColumnBeforeAction = tableAction('Add column left', 'addColumnBefore')
export const addColumnAfterAction = tableAction('Add column right', 'addColumnAfter')
export const deleteColumnAction = tableAction('Delete column', 'deleteColumn', leavesSome('deleteColumn'))
export const mergeOrSplitCellsAction = tableAction('Merge or split cells', 'mergeOrSplit')
export const deleteTableAction = tableAction('Delete table', 'deleteTable')

// The cells of the rows the selection covers, with their positions in the document.
const selectedRowCells = (state: EditorState) => {
  const { map, table, tableStart, top, bottom } = selectedRect(state)

  return map.cellsInRect({ left: 0, top, right: map.width, bottom }).map((pos) => ({ pos: tableStart + pos, cell: table.nodeAt(pos)! }))
}

const inTable = (editor: Editor) => isInTable(editor.state)

const isHeaderRow = (editor: Editor) =>
  inTable(editor) && selectedRowCells(editor.state).every(({ cell }) => cell.type.name === 'tableHeader')

// Not Tiptap's toggleHeaderRow, which only ever toggles the table's first row. Every cell is set from isHeaderRow, so a
// row with only some header cells becomes a header row, as the inactive button suggests.
export const toggleHeaderRowAction = defineAction({
  label: 'Header row',
  isAvailable,
  can: inTable,
  isActive: isHeaderRow,
  run: (editor) => {
    const type = editor.schema.nodes[isHeaderRow(editor) ? 'tableCell' : 'tableHeader']

    return editor
      .chain()
      .focus()
      .command(({ state, tr }) => {
        selectedRowCells(state).forEach(({ pos, cell }) => tr.setNodeMarkup(pos, type, cell.attrs))
        return true
      })
      .run()
  },
})

export type CellVerticalAlign = 'top' | 'middle' | 'bottom'

type CellProperty = 'backgroundColor' | 'verticalAlign'

// `defaultValue` is the stylesheet's default, stored as no value.
const styleAttribute = (name: CellProperty, property: string, defaultValue?: string) => ({
  default: null,
  parseHTML: (element: HTMLElement) => {
    const value = getStyleProperty(element, property)
    return value && value !== defaultValue ? value : null
  },
  renderHTML: (attributes: Record<string, unknown>) => (attributes[name] ? { style: `${property}: ${attributes[name]}` } : {}),
})

/** The attributes the table toolbar item adds to its cell and header cell extensions. */
export const CELL_PROPERTY_ATTRIBUTES: Record<CellProperty, Attributes[string]> = {
  backgroundColor: styleAttribute('backgroundColor', 'background-color'),
  verticalAlign: styleAttribute('verticalAlign', 'vertical-align', 'top'),
}

// Tiptap reads an attribute without parseHTML from the element's attribute of the same name, and writes it back.
const kept = (...names: string[]): Attributes => Object.fromEntries(names.map((name) => [name, { default: null }]))

// The inline style, without the properties an own attribute keeps, so clearing that attribute clears the property too.
const styleWithout = (...properties: string[]): Attributes[string] => ({
  default: null,
  parseHTML: (element) => {
    const { style } = element.cloneNode() as HTMLElement
    properties.forEach((property) => style.removeProperty(property))
    return style.cssText || null
  },
})

/**
 * The HTML attributes the table toolbar item keeps on its table, row and cell extensions, such as the borders and widths
 * of an e-mail. A cell writes a column width set in the editor as its `width`.
 */
export const TABLE_HTML_ATTRIBUTES: Record<'table' | 'tableRow' | 'tableCell', Attributes> = {
  table: { style: styleWithout(), ...kept('class', 'role', 'width', 'border', 'cellpadding', 'cellspacing', 'bgcolor', 'align') },
  tableRow: { ...kept('class'), style: styleWithout() },
  tableCell: {
    width: {
      default: null,
      renderHTML: ({ width, colwidth }) => ({ width: colwidth?.every(Boolean) ? colwidth.reduce((sum: number, w: number) => sum + w) : width }),
    },
    ...kept('height', 'bgcolor', 'valign'),
    style: styleWithout('background-color', 'vertical-align'),
    ...kept('class'),
  },
}

const hasCellProperty = (editor: Editor, name: CellProperty) =>
  isAvailable(editor) && ['tableCell', 'tableHeader'].every((type) => name in (editor.schema.nodes[type]?.spec.attrs ?? {}))

const currentCell = (state: EditorState) => (isInTable(state) ? selectionCell(state).nodeAfter : null)

// Not Tiptap's setCellAttribute, which does nothing when the selection's last cell already has the value.
const setCellProperty = (editor: Editor, name: CellProperty, value: string | null) =>
  editor
    .chain()
    .command(({ state, tr }) => {
      const { selection } = state
      const $cell = selectionCell(state)
      const set = (cell: ProseMirrorNode, pos: number) => cell.attrs[name] !== value && tr.setNodeAttribute(pos, name, value)

      if (selection instanceof CellSelection) selection.forEachCell(set)
      else set($cell.nodeAfter!, $cell.pos)

      return true
    })
    .run()

// These don't focus the editor, so a popover running them keeps focus and stays open.
export const cellBackgroundColorAction = defineAction<string | null>({
  label: 'Cell background color',
  isAvailable: (editor) => hasCellProperty(editor, 'backgroundColor'),
  can: inTable,
  getValue: (editor) => currentCell(editor.state)?.attrs.backgroundColor ?? undefined,
  run: (editor, value) => setCellProperty(editor, 'backgroundColor', value),
})

const VERTICAL_ALIGN_LABELS: Record<CellVerticalAlign, string> = { top: 'Align top', middle: 'Align middle', bottom: 'Align bottom' }

export const cellVerticalAlignAction = (align: CellVerticalAlign) =>
  defineAction({
    label: VERTICAL_ALIGN_LABELS[align],
    isAvailable: (editor) => hasCellProperty(editor, 'verticalAlign'),
    can: inTable,
    isActive: (editor) => inTable(editor) && (currentCell(editor.state)?.attrs.verticalAlign ?? 'top') === align,
    run: (editor) => setCellProperty(editor, 'verticalAlign', align === 'top' ? null : align),
  })

export const findTable = (editor: Editor) => findParentNode(({ type }) => type.name === 'table')(editor.state.selection)

export const shouldShowTableBubble = (editor: Editor) => editor.isEditable && editor.view.hasFocus() && !!findTable(editor)
