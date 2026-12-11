import type { Editor } from '@tiptap/core'
import { defineAction } from './action'

export type Mark = 'bold' | 'italic' | 'underline' | 'strike' | 'code' | 'subscript' | 'superscript'

// The script marks exclude each other, so Tiptap refuses to toggle one on over the other: `opposite` is removed first.
const MARKS: Record<Mark, { label: string; shortcut: string; opposite?: Mark }> = {
  bold: { label: 'Bold', shortcut: 'Mod-b' },
  italic: { label: 'Italic', shortcut: 'Mod-i' },
  underline: { label: 'Underline', shortcut: 'Mod-u' },
  strike: { label: 'Strike', shortcut: 'Mod-Shift-s' },
  code: { label: 'Code', shortcut: 'Mod-e' },
  subscript: { label: 'Subscript', shortcut: 'Mod-,', opposite: 'superscript' },
  superscript: { label: 'Superscript', shortcut: 'Mod-.', opposite: 'subscript' },
}

const activeOpposite = (editor: Editor, type: Mark) => {
  const { opposite } = MARKS[type]

  return opposite && editor.isActive(opposite) ? opposite : undefined
}

export const markAction = (type: Mark) => {
  const { label, shortcut } = MARKS[type]
  const action = defineAction({
    label,
    isAvailable: (editor) => !!editor.schema.marks[type],
    can: (editor) => !!activeOpposite(editor, type) || editor.can().toggleMark(type),
    isActive: (editor) => editor.isActive(type),
    run: (editor) => {
      const other = activeOpposite(editor, type)
      const chain = editor.chain().focus()

      return (other ? chain.unsetMark(other) : chain).toggleMark(type).run()
    },
  })

  return { ...action, shortcut }
}
