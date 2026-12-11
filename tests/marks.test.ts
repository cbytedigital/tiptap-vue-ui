import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { afterEach, describe, expect, it } from 'vitest'
import { getActiveLink, normalizeHref, setLink } from '../src/core/link'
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

describe('link helpers', () => {
  it('links the selection, edits the whole link from the cursor and removes it', () => {
    createEditor()

    expect(setLink(editor, 'tiptap.dev')).toBe(true)
    expect(editor.getHTML()).toContain('<a target="_blank" rel="noopener noreferrer nofollow" href="https://tiptap.dev">Hello world</a>')

    editor.commands.setTextSelection(3)
    expect(getActiveLink(editor)).toBe('https://tiptap.dev')
    setLink(editor, '/docs')
    expect(editor.getHTML()).toContain('href="/docs">Hello world</a>')

    setLink(editor, null)
    expect(editor.getHTML()).toBe('<p>Hello world</p>')
  })

  it('inserts the url as linked text at a bare cursor', () => {
    createEditor().commands.setTextSelection(1)

    setLink(editor, 'https://tiptap.dev')
    expect(editor.getHTML()).toContain('href="https://tiptap.dev">https://tiptap.dev</a>Hello world')
  })

  it('refuses unsafe urls', () => {
    createEditor()

    expect(setLink(editor, 'javascript:alert(1)')).toBe(false)
    expect(editor.getHTML()).toBe('<p>Hello world</p>')
  })

  it('normalizes hrefs', () => {
    expect(normalizeHref(' example.com ')).toBe('https://example.com')
    expect(['mailto:a@b.nl', '/path', '#top'].map(normalizeHref)).toEqual(['mailto:a@b.nl', '/path', '#top'])
  })
})

describe('formatShortcut', () => {
  it('formats for mac and other platforms', () => {
    expect(formatShortcut('Mod-Shift-z', true)).toBe('⌘⇧Z')
    expect(formatShortcut('Mod-Shift-z', false)).toBe('Ctrl+Shift+Z')
    expect(formatShortcut('Shift-Enter', true)).toBe('⇧↵')
  })
})
