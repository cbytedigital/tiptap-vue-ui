import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { afterEach, describe, expect, it } from 'vitest'
import { canToggleMark, isMarkActive, toggleMark } from '../src/core/marks'
import { formatShortcut } from '../src/core/shortcuts'

let editor: Editor

const createEditor = () => {
  editor = new Editor({ extensions: [StarterKit], content: '<p>Hello world</p>' })
  editor.commands.selectAll()

  return editor
}

afterEach(() => editor?.destroy())

describe('mark helpers', () => {
  it('toggles a mark on the selection', () => {
    createEditor()

    expect(toggleMark(editor, 'bold')).toBe(true)
    expect(isMarkActive(editor, 'bold')).toBe(true)
    expect(editor.getHTML()).toBe('<p><strong>Hello world</strong></p>')
  })

  it('refuses to toggle when the editor is read-only', () => {
    createEditor().setEditable(false)

    expect(canToggleMark(editor, 'italic')).toBe(false)
    expect(toggleMark(editor, 'italic')).toBe(false)
    expect(editor.getHTML()).toBe('<p>Hello world</p>')
  })
})

describe('formatShortcut', () => {
  it('formats for mac and other platforms', () => {
    expect(formatShortcut('Mod-Shift-z', true)).toBe('⌘⇧Z')
    expect(formatShortcut('Mod-Shift-z', false)).toBe('Ctrl+Shift+Z')
  })
})
