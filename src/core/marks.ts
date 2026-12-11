import { defineAction } from './action'

export type Mark = 'bold' | 'italic' | 'underline' | 'strike' | 'code'

const SHORTCUTS: Record<Mark, string> = {
  bold: 'Mod-b',
  italic: 'Mod-i',
  underline: 'Mod-u',
  strike: 'Mod-Shift-s',
  code: 'Mod-e',
}

const LABELS: Record<Mark, string> = { bold: 'Bold', italic: 'Italic', underline: 'Underline', strike: 'Strike', code: 'Code' }

/** Toggles the mark on the selection. */
export const markAction = (type: Mark) =>
  defineAction({
    label: LABELS[type],
    shortcut: SHORTCUTS[type],
    isAvailable: (editor) => !!editor.schema.marks[type],
    can: (editor) => editor.can().toggleMark(type),
    isActive: (editor) => editor.isActive(type),
    run: (editor) => editor.chain().focus().toggleMark(type).run(),
  })
