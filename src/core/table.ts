import { findParentNode, type Editor } from '@tiptap/core'
import type {} from '@tiptap/extension-table'
import type { EditorState } from '@tiptap/pm/state'
import { isInTable, selectedRect } from '@tiptap/pm/tables'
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

const tableAction = (label: string, command: TableCommand) =>
  defineAction({ label, isAvailable, can: (editor) => editor.can()[command](), run: (editor) => editor.chain().focus()[command]().run() })

export const addRowBeforeAction = tableAction('Add row above', 'addRowBefore')
export const addRowAfterAction = tableAction('Add row below', 'addRowAfter')
export const deleteRowAction = tableAction('Delete row', 'deleteRow')
export const addColumnBeforeAction = tableAction('Add column left', 'addColumnBefore')
export const addColumnAfterAction = tableAction('Add column right', 'addColumnAfter')
export const deleteColumnAction = tableAction('Delete column', 'deleteColumn')
export const mergeOrSplitCellsAction = tableAction('Merge or split cells', 'mergeOrSplit')
export const deleteTableAction = tableAction('Delete table', 'deleteTable')

// The cells of the rows the selection covers, with their positions in the document.
const selectedRowCells = (state: EditorState) => {
  const { map, table, tableStart, top, bottom } = selectedRect(state)

  return map.cellsInRect({ left: 0, top, right: map.width, bottom }).map((pos) => ({ pos: tableStart + pos, cell: table.nodeAt(pos)! }))
}

const isHeaderRow = (editor: Editor) =>
  isInTable(editor.state) && selectedRowCells(editor.state).every(({ cell }) => cell.type.name === 'tableHeader')

// Not Tiptap's toggleHeaderRow, which only ever toggles the table's first row. Every cell is set from isHeaderRow, so a
// row with only some header cells becomes a header row, as the inactive button suggests.
export const toggleHeaderRowAction = defineAction({
  label: 'Header row',
  isAvailable,
  can: (editor) => isInTable(editor.state),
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

export const findTable = (editor: Editor) => findParentNode(({ type }) => type.name === 'table')(editor.state.selection)

export const shouldShowTableBubble = (editor: Editor) => editor.isEditable && editor.view.hasFocus() && !!findTable(editor)
