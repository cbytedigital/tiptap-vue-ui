import { findParentNode, type Editor } from '@tiptap/core'
import type {} from '@tiptap/extension-table'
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

type TableCommand = 'addRowBefore' | 'addRowAfter' | 'deleteRow' | 'addColumnBefore' | 'addColumnAfter' | 'deleteColumn' | 'deleteTable'

const tableAction = (label: string, command: TableCommand) =>
  defineAction({ label, isAvailable, can: (editor) => editor.can()[command](), run: (editor) => editor.chain().focus()[command]().run() })

export const addRowBeforeAction = tableAction('Add row above', 'addRowBefore')
export const addRowAfterAction = tableAction('Add row below', 'addRowAfter')
export const deleteRowAction = tableAction('Delete row', 'deleteRow')
export const addColumnBeforeAction = tableAction('Add column left', 'addColumnBefore')
export const addColumnAfterAction = tableAction('Add column right', 'addColumnAfter')
export const deleteColumnAction = tableAction('Delete column', 'deleteColumn')
export const deleteTableAction = tableAction('Delete table', 'deleteTable')

export const findTable = (editor: Editor) => findParentNode(({ type }) => type.name === 'table')(editor.state.selection)

export const shouldShowTableBubble = (editor: Editor) => editor.isEditable && editor.view.hasFocus() && !!findTable(editor)
