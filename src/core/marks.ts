import type { Editor } from '@tiptap/core'

export type Mark = 'bold' | 'italic' | 'underline' | 'strike' | 'code'

export const MARK_SHORTCUTS: Record<Mark, string> = {
  bold: 'Mod-b',
  italic: 'Mod-i',
  underline: 'Mod-u',
  strike: 'Mod-Shift-s',
  code: 'Mod-e',
}

export const MARK_LABELS: Record<Mark, string> = {
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strike: 'Strike',
  code: 'Code',
}

export const isMarkInSchema = (editor: Editor, type: Mark) => !!editor.schema.marks[type]

export const canToggleMark = (editor: Editor, type: Mark) =>
  editor.isEditable && isMarkInSchema(editor, type) && editor.can().toggleMark(type)

export const isMarkActive = (editor: Editor, type: Mark) => editor.isActive(type)

export const toggleMark = (editor: Editor, type: Mark) =>
  canToggleMark(editor, type) && editor.chain().focus().toggleMark(type).run()
