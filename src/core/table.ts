import type {} from '@tiptap/extension-table'
import { defineAction } from './action'

export interface TableSize {
  rows: number
  cols: number
}

export const insertTableAction = defineAction<TableSize>({
  label: 'Insert table',
  isAvailable: (editor) => !!editor.schema.nodes.table,
  can: (editor) => !editor.isActive('table') && editor.can().insertTable(),
  run: (editor, size) => editor.chain().focus().insertTable({ ...size, withHeaderRow: true }).run(),
})
