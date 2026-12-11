import type { Editor } from '@tiptap/core'
import { defineAction } from './action'

export type Mark = 'bold' | 'italic' | 'underline' | 'strike' | 'code' | 'subscript' | 'superscript'

const SHORTCUTS: Record<Mark, string> = {
  bold: 'Mod-b',
  italic: 'Mod-i',
  underline: 'Mod-u',
  strike: 'Mod-Shift-s',
  code: 'Mod-e',
  subscript: 'Mod-,',
  superscript: 'Mod-.',
}

const LABELS: Record<Mark, string> = {
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strike: 'Strike',
  code: 'Code',
  subscript: 'Subscript',
  superscript: 'Superscript',
}

// The script marks exclude each other, so Tiptap refuses to toggle one on over the other: remove the other first.
const OPPOSITE: Partial<Record<Mark, Mark>> = { subscript: 'superscript', superscript: 'subscript' }

const opposite = (editor: Editor, type: Mark) => {
  const other = OPPOSITE[type]

  return other && editor.isActive(other) ? other : undefined
}

export const markAction = (type: Mark) =>
  defineAction({
    label: LABELS[type],
    shortcut: SHORTCUTS[type],
    isAvailable: (editor) => !!editor.schema.marks[type],
    can: (editor) => !!opposite(editor, type) || editor.can().toggleMark(type),
    isActive: (editor) => editor.isActive(type),
    run: (editor) => {
      const other = opposite(editor, type)
      const chain = editor.chain().focus()

      return (other ? chain.unsetMark(other) : chain).toggleMark(type).run()
    },
  })
