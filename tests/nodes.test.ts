import { Editor } from '@tiptap/core'
import { BackgroundColor, Color, TextStyle } from '@tiptap/extension-text-style'
import StarterKit from '@tiptap/starter-kit'
import { afterEach, describe, expect, it } from 'vitest'
import { isBlockquoteActive, toggleBlockquote } from '../src/core/blockquote'
import { canSetColor, getActiveColor, isColorInSchema, setColor } from '../src/core/colors'

let editor: Editor

const createEditor = (extensions = [StarterKit, TextStyle, Color, BackgroundColor]) => {
  editor = new Editor({ extensions, content: '<p>Hello world</p>' })
  editor.commands.selectAll()

  return editor
}

afterEach(() => editor?.destroy())

describe('blockquote helpers', () => {
  it('toggles a blockquote around the selection', () => {
    createEditor().commands.setTextSelection(3)

    expect(toggleBlockquote(editor)).toBe(true)
    expect(isBlockquoteActive(editor)).toBe(true)
    expect(editor.getHTML()).toBe('<blockquote><p>Hello world</p></blockquote><p></p>') // StarterKit's TrailingNode
  })
})

describe('color helpers', () => {
  it('sets and removes text and background colors', () => {
    createEditor()

    expect(setColor(editor, 'color', '#dc2626')).toBe(true)
    expect(setColor(editor, 'backgroundColor', '#fef9c3')).toBe(true)
    expect(getActiveColor(editor, 'color')).toBe('#dc2626')
    expect(getActiveColor(editor, 'backgroundColor')).toBe('#fef9c3')

    setColor(editor, 'color', null)
    setColor(editor, 'backgroundColor', null)
    expect(getActiveColor(editor, 'backgroundColor')).toBeUndefined()
    expect(editor.getHTML()).toBe('<p>Hello world</p>')
  })

  it('is unavailable without the extension or when read-only', () => {
    createEditor([StarterKit, TextStyle, Color])

    expect(isColorInSchema(editor, 'backgroundColor')).toBe(false)
    expect(setColor(editor, 'backgroundColor', '#fef9c3')).toBe(false)

    editor.setEditable(false)
    expect(canSetColor(editor, 'color')).toBe(false)
  })
})
