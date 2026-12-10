import type { Editor } from '@tiptap/core'

export type HistoryAction = 'undo' | 'redo'

export const HISTORY_SHORTCUTS: Record<HistoryAction, string> = { undo: 'Mod-z', redo: 'Mod-Shift-z' }

export const HISTORY_LABELS: Record<HistoryAction, string> = { undo: 'Undo', redo: 'Redo' }

export const canRunHistory = (editor: Editor, action: HistoryAction) => editor.isEditable && editor.can()[action]()

export const runHistory = (editor: Editor, action: HistoryAction) =>
  canRunHistory(editor, action) && editor.chain().focus()[action]().run()
