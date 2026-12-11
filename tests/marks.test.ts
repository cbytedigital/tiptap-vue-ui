import { Editor, type EditorOptions } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { afterEach, describe, expect, it } from 'vitest'
import { getActiveLink, getLinkRange, normalizeHref, setLink, shouldShowLinkBubble } from '../src/core/link'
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

describe('link bubble helpers', () => {
  // "Go to " = 1–7, "site a" = 7–13, " or " = 13–17, "site b" = 17–23
  const LINKS = '<p>Go to <a href="https://a.dev">site a</a> or <a href="https://b.dev">site b</a> now</p>'

  /** `hasFocus()` reads `document.activeElement`, so these editors are mounted and focused. */
  const createMountedEditor = (options: Partial<EditorOptions> = {}) => {
    editor = new Editor({
      element: document.body.appendChild(document.createElement('div')),
      extensions: [StarterKit],
      content: LINKS,
      ...options,
    })
    editor.view.focus()

    return editor
  }

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('finds the range of the link around the selection', () => {
    createMountedEditor()

    editor.commands.setTextSelection(9)
    expect(getLinkRange(editor)).toEqual({ from: 7, to: 13 })

    editor.commands.setTextSelection(3)
    expect(getLinkRange(editor)).toBeUndefined()
  })

  it('ignores a cursor right before a link and a selection across two links', () => {
    createMountedEditor()

    editor.commands.setTextSelection(7)
    expect(getLinkRange(editor)).toBeUndefined()

    editor.commands.setTextSelection({ from: 9, to: 19 })
    expect(getLinkRange(editor)).toBeUndefined()
  })

  it('shows the bubble only in a focused, editable editor with the cursor in a link', () => {
    createMountedEditor()
    editor.commands.setTextSelection(9)
    expect(shouldShowLinkBubble(editor)).toBe(true)

    editor.view.dom.blur()
    expect(shouldShowLinkBubble(editor)).toBe(false)

    editor.view.focus()
    editor.setEditable(false)
    expect(shouldShowLinkBubble(editor)).toBe(false)
  })

  it('never shows the bubble without the link extension', () => {
    createMountedEditor({ extensions: [StarterKit.configure({ link: false })] })
    editor.commands.setTextSelection(9)

    expect(shouldShowLinkBubble(editor)).toBe(false)
  })
})
