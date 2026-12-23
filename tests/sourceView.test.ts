import { Editor } from '@tiptap/core'
import { flushPromises, mount } from '@vue/test-utils'
import StarterKit from '@tiptap/starter-kit'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RichTextEditor from '../src/components/RichTextEditor.vue'
import SourceButton from '../src/components/SourceButton.vue'
import { getEditorHTML, indentHTML, prepareHTML } from '../src/core/html'
import { DEFAULT_TOOLBAR, getToolbarExtensions, resolveToolbar, type ToolbarSpec } from '../src/toolbar'

const nextFrames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

// jsdom has no layout: the bubble menus position themselves from the cursor's Range rects.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList
Range.prototype.getBoundingClientRect = () => new DOMRect()

describe('indentHTML', () => {
  const loaded = getToolbarExtensions(resolveToolbar(DEFAULT_TOOLBAR))
  /** The HTML the editor saves after loading `html`. */
  const save = (html: string) => {
    const editor = new Editor({
      extensions: [StarterKit.configure(loaded.starterKit), ...loaded.extensions],
      content: prepareHTML(html),
      parseOptions: { preserveWhitespace: 'full' },
    })
    const saved = getEditorHTML(editor)
    editor.destroy()

    return saved
  }

  it('puts nested blocks on their own lines and leaves running text alone', () => {
    expect(indentHTML('<p>a <strong>b</strong><br>c</p><ul><li><p>d</p><ul><li><p>e</p></li></ul></li></ul><table><tbody><tr><td>f</td></tr></tbody></table>')).toBe(
      `<p>a <strong>b</strong><br>c</p>
<ul>
  <li>
    <p>d</p>
    <ul>
      <li>
        <p>e</p>
      </li>
    </ul>
  </li>
</ul>
<table>
  <tbody>
    <tr>
      <td>f</td>
    </tr>
  </tbody>
</table>`,
    )
  })

  it.each([
    ['spaces around marks', '<p> a <strong> b </strong> <em>c</em> </p><p>d</p>'],
    ['spaces next to line breaks', '<p>a <br> <strong>b</strong><br> </p><p><br></p><p>c</p>'],
    ['non-breaking spaces', '<p>&nbsp;</p><p>&nbsp;a&nbsp;</p>'],
    ['paragraphs without text', '<p></p><p> </p><p></p>'],
    ['nested lists', '<ol type="a"><li><p>a </p><ul><li><p> b</p></li></ul></li><li><p></p></li></ol>'],
    ['code', '<p>a</p><pre><code>  if (a) {\n\n    b\n  }\n</code></pre><p>b</p>'],
    ['quotes and lines', '<blockquote><p>a</p><blockquote><p>b</p></blockquote></blockquote><hr><h2>c</h2>'],
    ['images side by side', '<p>a</p><img src="/a.png"><img src="/b.png" alt=""><p>b</p><img src="/c.png">'],
    [
      'tables',
      '<table><tbody><tr><th>a </th><td> </td><td></td></tr><tr><td><p>b</p><p>c</p></td><td><img src="/a.png"></td><td>d<br> </td></tr></tbody></table><p>e</p>',
    ],
  ])('gives the same document back for %s', (_, html) => {
    const saved = save(html)

    expect(save(indentHTML(saved))).toBe(saved)
    // Without the editor in between, which could hide a difference.
    if (!saved.includes('\n')) expect(prepareHTML(indentHTML(saved))).toBe(saved)
  })

  it('keeps a space between text and a block next to it', () => {
    const html = '<ul><li>a <ul><li>b</li></ul> c</li></ul>'

    expect(prepareHTML(indentHTML(html))).toBe(html)
  })
})

describe('source view', () => {
  const TOOLBAR: ToolbarSpec = [['undo', 'bold', 'link', 'image', 'source']]
  let wrapper: ReturnType<typeof mount<typeof RichTextEditor>>

  const editor = () => wrapper.vm.editor!
  const emitted = () => (wrapper.emitted('update:modelValue') ?? []).map(([html]) => html)
  const button = (label = 'HTML source') => wrapper.get<HTMLButtonElement>(`button[aria-label="${label}"]`)
  const field = () => wrapper.find<HTMLTextAreaElement>('textarea')
  const contentVisible = () => wrapper.get<HTMLElement>('.ttv-content').element.style.display !== 'none'

  const mountEditor = async (props: Record<string, unknown> = {}) => {
    wrapper = mount(RichTextEditor, {
      attachTo: document.body,
      props: {
        modelValue: '<p>Hello</p><p>World</p>',
        toolbar: TOOLBAR,
        'onUpdate:modelValue': (modelValue: string) => wrapper.setProps({ modelValue }),
        ...props,
      },
    })
    await flushPromises()
    await nextFrames()
  }

  const toggle = async () => {
    await button().trigger('click')
    await nextFrames()
    await nextFrames()
  }

  const open = async (props?: Record<string, unknown>) => {
    await mountEditor(props)
    await toggle()
  }

  afterEach(() => {
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('switches between the views, moves the focus along and changes nothing', async () => {
    await mountEditor()
    expect([contentVisible(), field().exists(), button().attributes('aria-pressed')]).toEqual([true, false, 'false'])

    await toggle()
    expect([contentVisible(), field().element.value, button().attributes('aria-pressed')]).toEqual([false, '<p>Hello</p>\n<p>World</p>', 'true'])
    expect(field().attributes()).toMatchObject({ 'aria-label': 'Rich text editor, HTML source', spellcheck: 'false' })
    expect(document.activeElement).toBe(field().element)

    await field().trigger('blur')
    await toggle()
    expect([contentVisible(), field().exists()]).toEqual([true, false])
    expect(editor().view.hasFocus()).toBe(true)
    expect(emitted()).toEqual([])
  })

  it('emits nothing for loaded HTML that the editor would save differently', async () => {
    await open({ modelValue: '<div>a</div>' })
    await toggle()

    expect(emitted()).toEqual([])
  })

  it('emits nothing on opening HTML that gets a trailing paragraph with the next transaction', async () => {
    await open({ modelValue: '<blockquote><p>a</p></blockquote>' })

    expect(emitted()).toEqual([])
    expect(field().element.selectionStart).toBe(0)
  })

  it('applies a change once: on leaving the field, or else on switching back', async () => {
    await open()
    await field().setValue('<p>Hello</p>\n<p>Vue</p>')
    expect(emitted()).toEqual([])

    await field().trigger('blur')
    expect(emitted()).toEqual(['<p>Hello</p><p>Vue</p>'])
    expect(field().element.value).toBe('<p>Hello</p>\n<p>Vue</p>')

    await toggle()
    expect(emitted()).toHaveLength(1)

    await toggle()
    await field().setValue('<p>Bye</p>')
    await toggle()
    expect(emitted().slice(1)).toEqual(['<p>Bye</p>'])
  })

  it('undoes only the source change', async () => {
    await mountEditor()
    editor().commands.insertContentAt(6, '!')
    await toggle()
    await field().setValue('<p>Bye</p>')
    await toggle()

    editor().commands.undo()
    expect(editor().getHTML()).toBe('<p>Hello!</p><p>World</p>')
    editor().commands.undo()
    expect(editor().getHTML()).toBe('<p>Hello</p><p>World</p>')
  })

  it('repairs and filters the HTML, and shows the result the next time', async () => {
    await open()
    await field().setValue('<p style="color: red">a <strong>b<script>alert(1)</script>')
    await field().trigger('blur')
    expect(emitted()).toEqual(['<p>a <strong>b</strong></p>'])
    expect(field().element.value).toContain('<script>')

    await toggle()
    await toggle()
    expect(field().element.value).toBe('<p>a <strong>b</strong></p>')
  })

  it("puts the host's content class around the field, where isolation.css does not undo it", async () => {
    await open({ ui: { content: 'own-content' } })

    expect(wrapper.find('.own-content > .ttv-source').exists()).toBe(true)
  })

  it.each([
    ['event handlers', '<img src="x" onerror="alert(1)"><p onclick="alert(1)">a</p><svg onload="alert(1)"></svg>'],
    ['frames and scripts', '<iframe srcdoc="<script>alert(1)</script>"></iframe><script>alert(1)</script><object data="javascript:alert(1)"></object>'],
    ['script links', '<p><a href="javascript:alert(1)">a</a><a href="java&#9;script:alert(1)">b</a><a href="data:text/html,x">c</a></p>'],
    ['markup that changes when it is parsed again', '<noscript><p title="</noscript><img src=x onerror=alert(1)>">'],
    ['a closing tag of the field itself', '</textarea><script>alert(1)</script>\n<p>a</p>'],
  ])('lets no %s through', async (_, html) => {
    await open()
    await field().setValue(html)
    await toggle()
    await toggle()

    const parsed = new DOMParser().parseFromString(emitted().at(-1) as string, 'text/html')
    const all = [...parsed.body.querySelectorAll('*'), ...editor().view.dom.querySelectorAll('*')]
    expect(all.filter((element) => element.matches('script, iframe, object, svg, noscript, [srcdoc], a:not([href^="http"])'))).toEqual([])
    expect(all.flatMap((element) => element.getAttributeNames()).filter((name) => name.startsWith('on'))).toEqual([])
  })

  it('accepts an empty field', async () => {
    await open()
    await field().setValue('')
    await toggle()

    expect(emitted()).toEqual(['<p></p>'])
  })

  it('switches off the other buttons and the bubble menus, also when the host allows editing again', async () => {
    await mountEditor({ modelValue: '<p>See <a href="https://tiptap.dev">Tiptap</a></p>' })
    editor().view.focus()
    editor().commands.setTextSelection(7)
    await nextFrames()
    expect(document.querySelector('.ttv-link-bubble')).not.toBeNull()

    await toggle()
    expect(document.querySelector('.ttv-link-bubble')).toBeNull()
    const disabled = () => ['Bold', 'Link', 'Insert image'].map((label) => button(label).element.disabled)
    expect(disabled()).toEqual([true, true, true])

    await wrapper.setProps({ editable: false })
    await wrapper.setProps({ editable: true })
    await nextFrames()
    expect(editor().isEditable).toBe(false)

    await toggle()
    expect(disabled()).toEqual([false, false, false])
  })

  it('stays closed in a read-only editor, and locks the field but not the way back', async () => {
    await mountEditor({ editable: false })
    expect(button().element.disabled).toBe(true)

    await wrapper.setProps({ editable: true })
    await toggle()
    await field().setValue('<p>Changed</p>')
    await wrapper.setProps({ editable: false })
    expect([field().element.readOnly, button().element.disabled]).toEqual([true, false])

    await toggle()
    expect(field().exists()).toBe(false)
    expect(emitted()).toEqual([])
    expect(editor().isEditable).toBe(false)
  })

  it('shows a new value from the host instead of changes that were not applied', async () => {
    await open()
    await field().setValue('<p>Mine</p>')
    await wrapper.setProps({ modelValue: '<p>From</p><p>host</p>' })
    expect(field().element.value).toBe('<p>From</p>\n<p>host</p>')

    await toggle()
    expect(emitted()).toEqual([])
    expect(editor().getHTML()).toBe('<p>From</p><p>host</p>')
  })

  it('cannot open while an image from the button or the clipboard uploads', async () => {
    let finish = (_: string) => {}
    await mountEditor({ uploadImage: () => new Promise<string>((resolve) => (finish = resolve)) })
    const file = new File(['x'], 'truck.png', { type: 'image/png' })
    const settle = async () => {
      await flushPromises()
      await nextFrames()
      await nextFrames()
    }

    const input = wrapper.get<HTMLInputElement>('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file] })
    await input.trigger('change')
    expect(button().element.disabled).toBe(true)
    finish('/a.png')
    await settle()
    expect(button().element.disabled).toBe(false)

    const paste = Object.assign(new Event('paste', { bubbles: true, cancelable: true }), {
      clipboardData: { files: [file], types: ['Files'], getData: () => '' },
    })
    editor().view.dom.dispatchEvent(paste)
    await settle()
    expect(button().element.disabled).toBe(true)
    finish('/b.png')
    await settle()
    expect(button().element.disabled).toBe(false)
    expect(emitted().at(-1)).toContain('src="/b.png"')
  })

  it('is not in the default toolbar', async () => {
    await mountEditor({ toolbar: undefined })

    expect(wrapper.find('button[aria-label="HTML source"]').exists()).toBe(false)
  })

  it('has a button that renders nothing outside a RichTextEditor', () => {
    const warn = vi.spyOn(console, 'warn')
    wrapper = mount(SourceButton) as never

    expect(wrapper.find('button').exists()).toBe(false)
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })
})
