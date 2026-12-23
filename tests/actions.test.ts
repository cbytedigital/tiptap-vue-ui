import { Editor, type AnyExtension } from '@tiptap/core'
import Image from '@tiptap/extension-image'
import { OrderedList } from '@tiptap/extension-list'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import TextAlign from '@tiptap/extension-text-align'
import { BackgroundColor, Color, FontFamily, TextStyle } from '@tiptap/extension-text-style'
import StarterKit from '@tiptap/starter-kit'
import { afterEach, describe, expect, it } from 'vitest'
import { defineAction } from '../src/core/action'
import { colorAction } from '../src/core/colors'
import { fontFamilyAction } from '../src/core/fontFamily'
import { headingAction } from '../src/core/headings'
import { historyAction } from '../src/core/history'
import { imageAction, imageAltAction, removeImageAction } from '../src/core/image'
import { linkAction } from '../src/core/link'
import { listStyleAction } from '../src/core/lists'
import { markAction } from '../src/core/marks'
import { nodeAction } from '../src/core/nodes'
import { CellSelection } from '@tiptap/pm/tables'
import { cellBackgroundColorAction, cellVerticalAlignAction, insertTableAction, mergeOrSplitCellsAction } from '../src/core/table'
import { alignAction } from '../src/core/textAlign'
import { TOOLBAR_ITEMS } from '../src/toolbar'

let editor: Editor

const createEditor = (extensions: AnyExtension[] = [StarterKit, TextStyle, Color, BackgroundColor]) => {
  editor = new Editor({ extensions, content: '<p>Hello world</p>' })
  editor.commands.selectAll()

  return editor
}

afterEach(() => editor?.destroy())

describe('defineAction', () => {
  const definition = { label: 'Clear', isAvailable: () => true, can: () => true, run: () => true }

  it('only runs in an editable editor where the action is available and allowed', () => {
    createEditor()
    expect(defineAction(definition).run(editor)).toBe(true)
    expect(defineAction({ ...definition, isAvailable: () => false }).run(editor)).toBe(false)
    expect(defineAction({ ...definition, can: () => false }).run(editor)).toBe(false)

    editor.setEditable(false)
    expect(defineAction(definition).canRun(editor)).toBe(false)
    expect(defineAction(definition).run(editor)).toBe(false)
  })

  it('is active while it has a value, unless told otherwise', () => {
    createEditor()

    expect(defineAction(definition).isActive(editor)).toBe(false)
    expect(defineAction<string>({ ...definition, getValue: () => 'x' }).isActive(editor)).toBe(true)
  })
})

describe('markAction', () => {
  it('toggles a mark on the selection', () => {
    createEditor()

    expect(markAction('bold').run(editor)).toBe(true)
    expect(markAction('bold').isActive(editor)).toBe(true)
    expect(editor.getHTML()).toBe('<p><strong>Hello world</strong></p>')
  })

  it('refuses to toggle when the editor is read-only', () => {
    createEditor().setEditable(false)

    expect(markAction('italic').canRun(editor)).toBe(false)
    expect(markAction('italic').run(editor)).toBe(false)
    expect(editor.getHTML()).toBe('<p>Hello world</p>')
  })
})

describe('nodeAction', () => {
  it.each([
    ['blockquote', '<blockquote><p>Hello world</p></blockquote><p></p>'], // StarterKit's TrailingNode
    ['bulletList', '<ul><li><p>Hello world</p></li></ul><p></p>'],
    ['orderedList', '<ol><li><p>Hello world</p></li></ol><p></p>'],
    ['codeBlock', '<pre><code>Hello world</code></pre><p></p>'],
  ] as const)('toggles a %s on and off', (type, html) => {
    createEditor().commands.setTextSelection(3)
    const action = nodeAction(type)

    expect(action.run(editor)).toBe(true)
    expect(action.isActive(editor)).toBe(true)
    expect(editor.getHTML()).toBe(html)

    action.run(editor)
    expect(action.isActive(editor)).toBe(false)
  })

  it('inserts a horizontal rule and a hard break, which are never active', () => {
    createEditor().commands.setTextSelection(6)

    expect(nodeAction('hardBreak').run(editor)).toBe(true)
    expect(editor.getHTML()).toBe('<p>Hello<br> world</p>')
    expect(nodeAction('horizontalRule').run(editor)).toBe(true)
    expect(editor.getHTML()).toContain('<hr>')
    expect(nodeAction('horizontalRule').isActive(editor)).toBe(false)
  })

  it('is unavailable without the extension', () => {
    createEditor([StarterKit.configure({ codeBlock: false })])

    expect(nodeAction('codeBlock').isAvailable(editor)).toBe(false)
    expect(nodeAction('codeBlock').run(editor)).toBe(false)
  })
})

describe('listStyleAction', () => {
  const createList = (content: string, extensions: AnyExtension[] = [StarterKit]) => {
    editor = new Editor({ extensions, content })

    return editor
  }
  // "one" starts at 3 in the outer list, "two" at 10 in the nested one.
  const NESTED = '<ol type="a"><li><p>one</p><ol><li><p>two</p></li></ol></li></ol>'

  it('sets and removes the style of the innermost ordered list only', () => {
    createList(NESTED).commands.setTextSelection(11)

    expect(listStyleAction('orderedList').getValue(editor)).toBe('a') // The second level's default
    expect(listStyleAction('orderedList').run(editor, 'I')).toBe(true)
    expect(editor.getHTML()).toBe('<ol type="a"><li><p>one</p><ol type="I"><li><p>two</p></li></ol></li></ol><p></p>') // StarterKit's TrailingNode
    expect(listStyleAction('orderedList').getValue(editor)).toBe('I')

    editor.commands.setTextSelection(4)
    expect(listStyleAction('orderedList').getValue(editor)).toBe('a')
    listStyleAction('orderedList').run(editor, null)
    expect(editor.getHTML()).toBe('<ol><li><p>one</p><ol type="I"><li><p>two</p></li></ol></li></ol><p></p>')
    expect(listStyleAction('orderedList').getValue(editor)).toBe('1')
  })

  it.each([
    ['outside a list', '<p>Hello</p>'],
    ['in a bullet list', '<ul><li><p>Hello</p></li></ul>'],
  ])('creates an ordered list in the style %s', (_, content) => {
    createList(content).commands.setTextSelection(3)

    expect(listStyleAction('orderedList').run(editor, 'i')).toBe(true)
    expect(editor.getHTML()).toMatch(/^<ol type="i"><li><p>Hello<\/p><\/li><\/ol>/)
    expect(listStyleAction('orderedList').getValue(editor)).toBe('i')
  })

  it('is unavailable when the ordered list lacks the attribute', () => {
    const OwnOrderedList = OrderedList.extend({ addAttributes: () => ({}) })
    createList('<ol><li><p>Hello</p></li></ol>', [StarterKit.configure({ orderedList: false }), OwnOrderedList]).commands.setTextSelection(3)

    expect(listStyleAction('orderedList').isAvailable(editor)).toBe(false)
    expect(listStyleAction('orderedList').run(editor, 'a')).toBe(false)
  })

  describe('bullet list', () => {
    const createBullets = (content: string) => createList(content, [StarterKit.configure({ bulletList: false }), ...TOOLBAR_ITEMS.bulletList.extensions])

    it('sets and removes the style of the innermost bullet list only', () => {
      createBullets('<ul style="list-style-type: square"><li><p>one</p><ul><li><p>two</p></li></ul></li></ul>').commands.setTextSelection(11)

      expect(listStyleAction('bulletList').getValue(editor)).toBe('circle')
      expect(listStyleAction('bulletList').run(editor, 'disc')).toBe(true)
      expect(editor.getHTML()).toBe(
        '<ul style="list-style-type: square;"><li><p>one</p><ul style="list-style-type: disc;"><li><p>two</p></li></ul></li></ul><p></p>',
      )
      expect(listStyleAction('bulletList').getValue(editor)).toBe('disc')

      editor.commands.setTextSelection(4)
      expect(listStyleAction('bulletList').getValue(editor)).toBe('square')
      listStyleAction('bulletList').run(editor, null)
      expect(editor.getHTML()).toBe('<ul><li><p>one</p><ul style="list-style-type: disc;"><li><p>two</p></li></ul></li></ul><p></p>')
    })

    it.each([
      ['outside a list', '<p>Hello</p>'],
      ['in an ordered list', '<ol type="i"><li><p>Hello</p></li></ol>'],
    ])('creates a bullet list in the style %s', (_, content) => {
      createBullets(content).commands.setTextSelection(3)

      expect(listStyleAction('bulletList').run(editor, 'circle')).toBe(true)
      expect(editor.getHTML()).toMatch(/^<ul style="list-style-type: circle;"><li><p>Hello<\/p><\/li><\/ul>/)
    })

    it('drops the style when switching a styled list to the other kind', () => {
      createBullets('<ul style="list-style-type: square"><li><p>a</p></li></ul><ol type="I"><li><p>b</p></li></ol>')

      editor.chain().setTextSelection(3).toggleOrderedList().setTextSelection(10).toggleBulletList().run()
      expect(editor.getHTML()).toBe('<ol><li><p>a</p></li></ol><ul><li><p>b</p></li></ul><p></p>')
    })

    it('is unavailable when the bullet list lacks the attribute', () => {
      createList('<ul><li><p>Hello</p></li></ul>').commands.setTextSelection(3)

      expect(listStyleAction('bulletList').isAvailable(editor)).toBe(false)
      expect(listStyleAction('bulletList').run(editor, 'disc')).toBe(false)
    })
  })
})

describe('headingAction', () => {
  it('toggles a heading of its level', () => {
    createEditor().commands.setTextSelection(3)

    expect(headingAction(2).run(editor)).toBe(true)
    expect(headingAction(2).isActive(editor)).toBe(true)
    expect(headingAction(3).isActive(editor)).toBe(false)
    expect(editor.getHTML()).toBe('<h2>Hello world</h2><p></p>')
  })
})

describe('historyAction', () => {
  it('undoes and redoes, and is unavailable without a history extension', () => {
    createEditor()
    markAction('bold').run(editor)

    expect(historyAction('undo').run(editor)).toBe(true)
    expect(editor.getHTML()).toBe('<p>Hello world</p>')
    expect(historyAction('redo').run(editor)).toBe(true)
    expect(editor.getHTML()).toBe('<p><strong>Hello world</strong></p>')

    editor.destroy()
    createEditor([StarterKit.configure({ undoRedo: false })])
    expect(historyAction('undo').isAvailable(editor)).toBe(false)
  })
})

describe('colorAction', () => {
  it('sets and removes text and background colors', () => {
    createEditor()

    expect(colorAction('color').run(editor, '#dc2626')).toBe(true)
    expect(colorAction('backgroundColor').run(editor, '#fef9c3')).toBe(true)
    expect(colorAction('color').getValue(editor)).toBe('#dc2626')
    expect(colorAction('backgroundColor').isActive(editor)).toBe(true)

    colorAction('color').run(editor, null)
    colorAction('backgroundColor').run(editor, null)
    expect(colorAction('backgroundColor').getValue(editor)).toBeUndefined()
    expect(editor.getHTML()).toBe('<p>Hello world</p>')
  })

  it('is unavailable without the extension', () => {
    createEditor([StarterKit, TextStyle, Color])

    expect(colorAction('backgroundColor').isAvailable(editor)).toBe(false)
    expect(colorAction('backgroundColor').run(editor, '#fef9c3')).toBe(false)
  })
})

describe('fontFamilyAction', () => {
  it('sets and resets the font family', () => {
    createEditor([StarterKit, TextStyle, FontFamily])

    expect(fontFamilyAction.run(editor, 'Georgia, Times New Roman, serif')).toBe(true)
    expect(fontFamilyAction.getValue(editor)).toBe('Georgia, Times New Roman, serif')

    fontFamilyAction.run(editor, null)
    expect(fontFamilyAction.getValue(editor)).toBeUndefined()
    expect(editor.getHTML()).toBe('<p>Hello world</p>')
  })
})

describe('alignAction', () => {
  it('aligns the selected paragraph', () => {
    createEditor([StarterKit, TextAlign.configure({ types: ['paragraph'] })])

    expect(alignAction('center').run(editor)).toBe(true)
    expect(alignAction('center').isActive(editor)).toBe(true)
    expect(editor.getHTML()).toBe('<p style="text-align: center;">Hello world</p>')
  })

  it('is unavailable without the extension', () => {
    createEditor([StarterKit])

    expect(alignAction('right').isAvailable(editor)).toBe(false)
  })
})

describe('imageAction', () => {
  it('inserts an image, and is unavailable without the extension', () => {
    createEditor([StarterKit, Image])

    expect(imageAction.run(editor, { src: '/truck.png', alt: 'Truck' })).toBe(true)
    expect(editor.getHTML()).toContain('<img src="/truck.png" alt="Truck">')

    editor.destroy()
    expect(imageAction.isAvailable(createEditor([StarterKit]))).toBe(false)
  })
})

describe('imageAltAction and removeImageAction', () => {
  it('only run on a selected image, and are unavailable without the extension', () => {
    createEditor([StarterKit, Image]).commands.setContent('<p>a</p><img src="/truck.png"><p>b</p>')
    editor.commands.setTextSelection(1)
    expect([imageAltAction.run(editor, 'Truck'), removeImageAction.run(editor)]).toEqual([false, false])
    expect(imageAltAction.getValue(editor)).toBeUndefined()

    editor.commands.setNodeSelection(3)
    expect(imageAltAction.getValue(editor)).toBe('')
    expect(imageAltAction.run(editor, ' Truck ')).toBe(true)
    expect(imageAltAction.getValue(editor)).toBe('Truck')
    expect(editor.getHTML()).toContain('<img src="/truck.png" alt="Truck">')

    expect(removeImageAction.run(editor)).toBe(true)
    expect(editor.getHTML()).toBe('<p>a</p><p>b</p>')

    editor.destroy()
    createEditor([StarterKit])
    expect([imageAltAction, removeImageAction].map((action) => action.isAvailable(editor))).toEqual([false, false])
  })
})

describe('linkAction', () => {
  it('links the selection, edits the whole link from the cursor and removes it', () => {
    createEditor()

    expect(linkAction.run(editor, 'tiptap.dev')).toBe(true)
    expect(editor.getHTML()).toContain('<a target="_blank" rel="noopener noreferrer nofollow" href="https://tiptap.dev">Hello world</a>')

    editor.commands.setTextSelection(3)
    expect(linkAction.getValue(editor)).toBe('https://tiptap.dev')
    linkAction.run(editor, '/docs')
    expect(editor.getHTML()).toContain('href="/docs">Hello world</a>')

    linkAction.run(editor, null)
    expect(editor.getHTML()).toBe('<p>Hello world</p>')
  })

  it('inserts the url as linked text at a bare cursor', () => {
    createEditor().commands.setTextSelection(1)

    linkAction.run(editor, 'https://tiptap.dev')
    expect(editor.getHTML()).toContain('href="https://tiptap.dev">https://tiptap.dev</a>Hello world')
  })

  it('refuses unsafe urls', () => {
    createEditor()

    expect(linkAction.run(editor, 'javascript:alert(1)')).toBe(false)
    expect(editor.getHTML()).toBe('<p>Hello world</p>')
  })
})

describe('insertTableAction', () => {
  it('refuses to insert a table inside a table, and is unavailable without the extension', () => {
    createEditor([StarterKit, Table, TableRow, TableHeader, TableCell])

    expect(insertTableAction.run(editor, { rows: 2, cols: 2 })).toBe(true)
    expect(insertTableAction.canRun(editor)).toBe(false)
    expect(insertTableAction.run(editor, { rows: 2, cols: 2 })).toBe(false)
    expect(editor.$nodes('table')).toHaveLength(1)

    editor.destroy()
    expect(insertTableAction.isAvailable(createEditor([StarterKit]))).toBe(false)
  })
})

describe('mergeOrSplitCellsAction', () => {
  // The cells' text: "a" 4, "b" 9, "c" 15, "d" 20.
  const createTable = (table = '<tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr>') => {
    editor = new Editor({ extensions: [StarterKit, Table, TableRow, TableHeader, TableCell], content: `<table>${table}</table>` })

    return editor
  }
  const selectCells = (anchor: number, head: number) => {
    const { doc, tr } = editor.state
    editor.view.dispatch(tr.setSelection(CellSelection.create(doc, doc.resolve(anchor).before(-1), doc.resolve(head).before(-1))))
  }
  const firstCell = () => editor.$node('tableCell')!.attributes

  it('merges the selected cells into one', () => {
    createTable()
    selectCells(4, 9)

    expect(mergeOrSplitCellsAction.run(editor)).toBe(true)
    expect(editor.$nodes('tableCell')).toHaveLength(3)
    expect(firstCell()).toMatchObject({ colspan: 2, rowspan: 1 })
  })

  it('splits a merged cell again', () => {
    createTable('<tr><td colspan="2">ab</td></tr><tr><td>c</td><td>d</td></tr>').commands.setTextSelection(4)

    expect(mergeOrSplitCellsAction.run(editor)).toBe(true)
    expect(editor.$nodes('tableCell')).toHaveLength(4)
    expect(firstCell()).toMatchObject({ colspan: 1, rowspan: 1 })
  })

  it('cannot run with the cursor in a single, unmerged cell', () => {
    createTable().commands.setTextSelection(4)

    expect(mergeOrSplitCellsAction.canRun(editor)).toBe(false)
    expect(mergeOrSplitCellsAction.run(editor)).toBe(false)
    expect(editor.$nodes('tableCell')).toHaveLength(4)
  })
})

describe('cell property actions', () => {
  // The cells' text: "a" 4, "b" 9, "c" 16, "d" 21.
  const createTable = (extensions: AnyExtension[] = TOOLBAR_ITEMS.table.extensions) => {
    editor = new Editor({
      extensions: [StarterKit, ...extensions],
      content: '<table><tr><th>a</th><th>b</th></tr><tr><td>c</td><td style="background-color: #fee2e2">d</td></tr></table>',
    })

    return editor
  }
  const selectCells = (anchor: number, head: number) => {
    const { doc, tr } = editor.state
    editor.view.dispatch(tr.setSelection(CellSelection.create(doc, doc.resolve(anchor).before(-1), doc.resolve(head).before(-1))))
  }
  // Read from the parsed HTML, as jsdom writes colors as rgb().
  const cellStyles = (property: 'backgroundColor' | 'verticalAlign') =>
    [...new DOMParser().parseFromString(editor.getHTML(), 'text/html').querySelectorAll<HTMLElement>('th, td')].map((cell) => cell.style[property])
  const RED = 'rgb(254, 226, 226)'

  it('sets a background color on every selected cell, also when the last one already has it', () => {
    createTable()
    selectCells(4, 21)

    expect(cellBackgroundColorAction.run(editor, '#fee2e2')).toBe(true)
    expect(cellStyles('backgroundColor')).toEqual([RED, RED, RED, RED])
    expect(cellBackgroundColorAction.getValue(editor)).toBe('#fee2e2')
  })

  it('removes the background color with null', () => {
    createTable().commands.setTextSelection(21)

    expect(cellBackgroundColorAction.getValue(editor)).toBe('#fee2e2')
    cellBackgroundColorAction.run(editor, null)
    expect(cellStyles('backgroundColor')).toEqual(['', '', '', ''])
    expect(cellBackgroundColorAction.getValue(editor)).toBeUndefined()
  })

  it('sets the vertical alignment of every selected cell, writing no style for top', () => {
    createTable()
    selectCells(4, 16)

    expect(cellVerticalAlignAction('top').isActive(editor)).toBe(true)
    cellVerticalAlignAction('bottom').run(editor)
    expect(cellStyles('verticalAlign')).toEqual(['bottom', '', 'bottom', ''])
    expect([cellVerticalAlignAction('top').isActive(editor), cellVerticalAlignAction('bottom').isActive(editor)]).toEqual([false, true])

    cellVerticalAlignAction('top').run(editor)
    expect(cellStyles('verticalAlign')).toEqual(['', '', '', ''])
  })

  it('cannot run outside a table', () => {
    editor = new Editor({ extensions: [StarterKit, ...TOOLBAR_ITEMS.table.extensions], content: '<p>a</p><table><tr><td>b</td></tr></table>' })
    editor.commands.setTextSelection(1)

    expect(cellBackgroundColorAction.canRun(editor)).toBe(false)
    expect(cellVerticalAlignAction('middle').canRun(editor)).toBe(false)
  })

  it('is unavailable with cell extensions that lack the attributes', () => {
    createTable([Table, TableRow, TableHeader, TableCell])

    expect(cellBackgroundColorAction.isAvailable(editor)).toBe(false)
    expect(cellVerticalAlignAction('middle').isAvailable(editor)).toBe(false)
  })
})
