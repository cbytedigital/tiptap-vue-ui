import Image from '@tiptap/extension-image'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import RichTextEditor from '../src/components/RichTextEditor.vue'

const png = (name: string) => new File(['x'], name, { type: 'image/png' })
const text = new File(['x'], 'notes.txt', { type: 'text/plain' })
const img = (name: string) => `<img src="/${name}" alt="${name}">`

// jsdom has no layout: the bubble menus position themselves from the cursor's Range rects.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList
Range.prototype.getBoundingClientRect = () => new DOMRect()

/** Uploads that the test finishes itself, by file name. */
let uploads: Record<string, { resolve: () => void; reject: (error: Error) => void }>
const uploadImage = (file: File) =>
  new Promise<string>((resolve, reject) => (uploads[file.name] = { resolve: () => resolve(`/${file.name}`), reject }))

const mountEditor = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(RichTextEditor, { attachTo: document.body, props: { modelValue: '<p>One</p><p>Two</p>', uploadImage, ...props } })
  await flushPromises()

  const view = wrapper.vm.editor!.view
  const fire = async (type: string, property: string, data: object) => {
    const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { clientX: 0, clientY: 0, [property]: data })
    view.dom.dispatchEvent(event)
    await flushPromises()
    return event
  }

  return {
    wrapper,
    view,
    editor: wrapper.vm.editor!,
    html: () => wrapper.vm.editor!.getHTML(),
    placeholders: () => wrapper.findAll('.ttv-image-placeholder').map((element) => element.text()),
    errors: () => (wrapper.emitted('image-error') ?? []).map(([error, file]) => [(error as Error).message, (file as File).name]),
    // jsdom has no layout, so the position under the pointer is given.
    drop: (files: File[], pos: number) => {
      view.posAtCoords = () => ({ pos, inside: -1, affinity: 1 })
      return fire('drop', 'dataTransfer', { files, types: ['Files'], getData: () => '' })
    },
    paste: (files: File[], html = '') =>
      fire('paste', 'clipboardData', { files, types: html ? ['text/html', 'Files'] : ['Files'], getData: (type: string) => (type === 'text/html' ? html : '') }),
    finish: async (name: string) => {
      uploads[name]!.resolve()
      await flushPromises()
    },
    fail: async (name: string) => {
      uploads[name]!.reject(new Error('Too large'))
      await flushPromises()
    },
  }
}

beforeEach(() => (uploads = {}))
afterEach(() => (document.body.innerHTML = ''))

describe('dropping images', () => {
  it('shows a placeholder outside the content, then the image at the drop position', async () => {
    const { wrapper, drop, finish, html, placeholders } = await mountEditor()

    expect((await drop([png('a.png')], 5)).defaultPrevented).toBe(true)
    expect(placeholders()).toEqual(['Uploading a.png…'])
    expect(html()).toBe('<p>One</p><p>Two</p>')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await finish('a.png')
    expect(placeholders()).toEqual([])
    expect(wrapper.emitted('update:modelValue')).toEqual([[`<p>One</p>${img('a.png')}<p>Two</p>`]])
  })

  it.each([
    ['c.png', 'b.png', 'a.png'],
    ['b.png', 'a.png', 'c.png'],
    ['a.png', 'c.png', 'b.png'],
  ])('keeps the order of the files when they finish as %s, %s, %s', async (...order) => {
    const { drop, finish, html } = await mountEditor()

    await drop([png('a.png'), png('b.png'), png('c.png')], 5)
    for (const name of order) await finish(name)

    expect(html()).toBe(`<p>One</p>${img('a.png')}${img('b.png')}${img('c.png')}<p>Two</p>`)
  })

  it('follows edits during the upload, and leaves the cursor alone', async () => {
    const { editor, drop, finish, html } = await mountEditor()

    await drop([png('a.png')], 5)
    editor.commands.insertContentAt(1, 'Number ')
    editor.commands.setTextSelection(3)
    await finish('a.png')

    expect(html()).toBe(`<p>Number One</p>${img('a.png')}<p>Two</p>`)
    expect(editor.state.selection.from).toBe(3)
  })

  it('reports a failed upload and still inserts the others', async () => {
    const { drop, finish, fail, html, errors, placeholders } = await mountEditor()

    await drop([png('a.png'), png('b.png')], 5)
    await fail('a.png')
    await finish('b.png')

    expect(errors()).toEqual([['Too large', 'a.png']])
    expect(placeholders()).toEqual([])
    expect(html()).toBe(`<p>One</p>${img('b.png')}<p>Two</p>`)
  })

  it('rejects files that are not images, without the browser opening them', async () => {
    const { drop, errors, placeholders } = await mountEditor()

    expect((await drop([text], 5)).defaultPrevented).toBe(true)
    expect(errors()).toEqual([['notes.txt is not an image', 'notes.txt']])
    expect(placeholders()).toEqual([])
  })

  it('puts the image below a code block, and inside a table cell', async () => {
    const code = await mountEditor({ modelValue: '<pre><code>const a = 1</code></pre><p>Two</p>' })
    await code.drop([png('a.png')], 4)
    await code.finish('a.png')
    expect(code.html()).toBe(`<pre><code>const a = 1</code></pre>${img('a.png')}<p>Two</p>`)

    const table = await mountEditor({ modelValue: '<table><tbody><tr><td><p>Cell</p></td></tr></tbody></table>' })
    await table.drop([png('b.png')], 8)
    await table.finish('b.png')
    expect(table.wrapper.find('td img[src="/b.png"]').exists()).toBe(true)
  })

  it('leaves a drag within the editor to ProseMirror', async () => {
    const { view, drop, placeholders } = await mountEditor()

    view.dragging = { slice: view.state.doc.slice(0, 5), move: true }
    await drop([png('a.png')], 5)

    expect(placeholders()).toEqual([])
  })

  it('accepts nothing in a read-only editor, without the browser opening the file', async () => {
    const { drop, placeholders, errors } = await mountEditor({ editable: false })

    expect((await drop([png('a.png')], 5)).defaultPrevented).toBe(true)
    expect(placeholders()).toEqual([])
    expect(errors()).toEqual([])
  })

  it('is off without the image item', async () => {
    const { drop, placeholders } = await mountEditor({ toolbar: ['bold'] })

    await drop([png('a.png')], 5)
    expect(placeholders()).toEqual([])
    expect(uploads).toEqual({})
  })

  it('works with an own Image extension and without an upload function', async () => {
    const { drop, html } = await mountEditor({
      extensions: [Image.configure({ allowBase64: true, HTMLAttributes: { class: 'own' } })],
      uploadImage: undefined,
    })

    await drop([png('a.png')], 5)
    await vi.waitFor(() => expect(html()).toContain('<img class="own" src="data:image/png;base64,eA==" alt="a.png">'))
  })

  it('uses the upload function of the moment', async () => {
    const { wrapper, drop, html } = await mountEditor()

    await wrapper.setProps({ uploadImage: async () => '/new.png' })
    await drop([png('a.png')], 5)

    expect(html()).toContain('<img src="/new.png" alt="a.png">')
  })

  it.each([0, 5, 10])('discards the image when the host replaces the document (dropped at %i)', async (pos) => {
    const { wrapper, drop, finish, html, placeholders } = await mountEditor()

    await drop([png('a.png')], pos)
    await wrapper.setProps({ modelValue: '<p>Another document</p>' })
    expect(placeholders()).toEqual([])

    await finish('a.png')
    expect(html()).toBe('<p>Another document</p>')
  })

  it('ignores an upload that finishes after unmounting', async () => {
    const { wrapper, drop, finish } = await mountEditor()

    await drop([png('a.png')], 5)
    wrapper.unmount()
    await expect(finish('a.png')).resolves.toBeUndefined()
  })

  it('undoes only the image', async () => {
    const { editor, drop, finish, html } = await mountEditor()

    editor.commands.insertContentAt(4, '!')
    await drop([png('a.png')], 6)
    await finish('a.png')
    expect(html()).toBe(`<p>One!</p>${img('a.png')}<p>Two</p>`)

    editor.commands.undo()
    expect(html()).toBe('<p>One!</p><p>Two</p>')
  })
})

describe('pasting images', () => {
  it('uploads an image from the clipboard, in place of the selection', async () => {
    const { editor, paste, finish, html } = await mountEditor()

    editor.commands.setTextSelection({ from: 6, to: 9 })
    await paste([png('a.png')])
    await finish('a.png')

    expect(html()).toContain(img('a.png'))
    expect(html()).not.toContain('Two')
  })

  it('pastes the HTML when the clipboard has both', async () => {
    const { paste, html, placeholders } = await mountEditor()

    await paste([png('a.png')], '<p>From Word</p>')

    expect(placeholders()).toEqual([])
    expect(html()).toContain('From Word')
  })
})

it('reports a failure of the image button too', async () => {
  const { wrapper, errors } = await mountEditor()
  const input = wrapper.get('input[type="file"]')

  Object.defineProperty(input.element, 'files', { value: [text] })
  await input.trigger('change')
  await flushPromises()

  expect(errors()).toEqual([['notes.txt is not an image', 'notes.txt']])
})

describe('injection', () => {
  const ATTACKS = [
    '<script>alert(1)</script>',
    '<img src="/x.png" onerror="alert(1)" onload="alert(1)" srcdoc="x">',
    '<svg onload="alert(1)"><script>alert(1)</script></svg>',
    '<iframe src="javascript:alert(1)" srcdoc="<script>alert(1)</script>"></iframe>',
    '<p onclick="alert(1)">Text <a href="javascript:alert(1)" onclick="alert(1)">a</a><a href=" java\nscript:alert(1)">b</a><a href="data:text/html,<script>alert(1)</script>">c</a></p>',
    '<table onclick="alert(1)"><tbody><tr onclick="alert(1)"><td onclick="alert(1)"><p>Cell</p></td></tr></tbody></table>',
    '<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=alert(1)&gt;">',
  ].join('')

  const expectSafe = (root: ParentNode) => {
    expect(root.querySelector('script, iframe, svg, math, style')).toBeNull()
    for (const { attributes } of root.querySelectorAll('*')) {
      for (const { name, value } of attributes) {
        expect(name).not.toMatch(/^(on|srcdoc)/)
        if (name === 'href') expect(value.replace(/\s/g, '')).not.toMatch(/^(javascript|data|vbscript):/i)
      }
    }
  }
  const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html').body

  it('strips scripts, event handlers and unsafe links from loaded and pasted HTML', async () => {
    const loaded = await mountEditor({ modelValue: ATTACKS })
    expectSafe(loaded.view.dom)
    expectSafe(parse(loaded.html()))

    const pasted = await mountEditor()
    await pasted.paste([], ATTACKS)
    expect(pasted.html()).toContain('Cell')
    expectSafe(pasted.view.dom)
    expectSafe(parse(pasted.html()))
  })

  it('treats the file name and the uploaded url as text', async () => {
    const attack = '"><img src=x onerror=alert(1)>'
    const { view, drop, finish, html, placeholders } = await mountEditor()

    await drop([png(attack)], 5)
    expect(placeholders()).toEqual([`Uploading ${attack}…`])
    expect(view.dom.querySelector('img[onerror]')).toBeNull()

    await finish(attack)
    const images = parse(html()).querySelectorAll('img')
    expect(images).toHaveLength(1)
    expect(images[0]!.alt).toBe(attack)
    expect(images[0]!.getAttribute('src')).toBe(`/${attack}`)
    expectSafe(parse(html()))
  })
})
