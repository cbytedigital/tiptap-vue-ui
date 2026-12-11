import { Editor, type AnyExtension } from '@tiptap/core'
import TextAlign from '@tiptap/extension-text-align'
import { BackgroundColor, Color, FontFamily, TextStyle } from '@tiptap/extension-text-style'
import StarterKit from '@tiptap/starter-kit'
import { afterEach, describe, expect, it } from 'vitest'
import { canSetColor, getActiveColor, isColorInSchema, setColor } from '../src/core/colors'
import { getActiveFontFamily, setFontFamily } from '../src/core/fontFamily'
import { applyNode, canApplyNode, isNodeActive } from '../src/core/nodes'
import { canSetTextAlign, isTextAlignActive, setTextAlign } from '../src/core/textAlign'

let editor: Editor

const createEditor = (extensions: AnyExtension[] = [StarterKit, TextStyle, Color, BackgroundColor]) => {
  editor = new Editor({ extensions, content: '<p>Hello world</p>' })
  editor.commands.selectAll()

  return editor
}

afterEach(() => editor?.destroy())

describe('node helpers', () => {
  it.each([
    ['blockquote', '<blockquote><p>Hello world</p></blockquote><p></p>'], // StarterKit's TrailingNode
    ['bulletList', '<ul><li><p>Hello world</p></li></ul><p></p>'],
    ['orderedList', '<ol><li><p>Hello world</p></li></ol><p></p>'],
    ['codeBlock', '<pre><code>Hello world</code></pre><p></p>'],
  ] as const)('toggles a %s on and off', (type, html) => {
    createEditor().commands.setTextSelection(3)

    expect(applyNode(editor, type)).toBe(true)
    expect(isNodeActive(editor, type)).toBe(true)
    expect(editor.getHTML()).toBe(html)

    applyNode(editor, type)
    expect(isNodeActive(editor, type)).toBe(false)
  })

  it('inserts a horizontal rule and a hard break, which are never active', () => {
    createEditor().commands.setTextSelection(6)

    expect(applyNode(editor, 'hardBreak')).toBe(true)
    expect(editor.getHTML()).toBe('<p>Hello<br> world</p>')
    expect(applyNode(editor, 'horizontalRule')).toBe(true)
    expect(editor.getHTML()).toContain('<hr>')
    expect(isNodeActive(editor, 'horizontalRule')).toBe(false)
  })

  it('is unavailable without the extension or when read-only', () => {
    createEditor([StarterKit.configure({ codeBlock: false })])

    expect(canApplyNode(editor, 'codeBlock')).toBe(false)

    editor.setEditable(false)
    expect(applyNode(editor, 'bulletList')).toBe(false)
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

describe('text align helpers', () => {
  it('aligns the selected paragraph', () => {
    createEditor([StarterKit, TextAlign.configure({ types: ['paragraph'] })])

    expect(setTextAlign(editor, 'center')).toBe(true)
    expect(isTextAlignActive(editor, 'center')).toBe(true)
    expect(editor.getHTML()).toBe('<p style="text-align: center;">Hello world</p>')
  })

  it('is unavailable without the extension', () => {
    createEditor([StarterKit])

    expect(canSetTextAlign(editor, 'right')).toBe(false)
  })
})

describe('font family helpers', () => {
  it('sets and resets the font family', () => {
    createEditor([StarterKit, TextStyle, FontFamily])

    expect(setFontFamily(editor, 'Georgia, Times New Roman, serif')).toBe(true)
    expect(getActiveFontFamily(editor)).toBe('Georgia, Times New Roman, serif')

    setFontFamily(editor, null)
    expect(getActiveFontFamily(editor)).toBeUndefined()
    expect(editor.getHTML()).toBe('<p>Hello world</p>')
  })
})
