import { Editor, type EditorOptions } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { afterEach, describe, expect, it } from 'vitest'
import { getLinkRange, normalizeHref, shouldShowLinkBubble } from '../src/core/link'

let editor: Editor

afterEach(() => editor?.destroy())

describe('normalizeHref', () => {
  it('prefixes https unless the href has a scheme or is relative', () => {
    expect(normalizeHref(' example.com ')).toBe('https://example.com')
    expect(['mailto:a@b.nl', '/path', '#top'].map(normalizeHref)).toEqual(['mailto:a@b.nl', '/path', '#top'])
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
