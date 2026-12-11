import { Extension } from '@tiptap/core'
import Image from '@tiptap/extension-image'
import { BulletList, OrderedList } from '@tiptap/extension-list'
import { Table, TableCell, TableHeader } from '@tiptap/extension-table'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import RichTextEditor from '../src/components/RichTextEditor.vue'
import LinkBubbleMenu from '../src/components/LinkBubbleMenu.vue'
import TableBubbleMenu from '../src/components/TableBubbleMenu.vue'
import { TOOLBAR_ITEMS } from '../src/toolbar'

const nextFrames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

const OwnButton = defineComponent({
  props: { active: Boolean },
  setup: (props, { slots }) => () => h('button', { type: 'button', class: ['own-button', { 'own-button--active': props.active }] }, slots.default?.()),
})

const mountEditor = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(RichTextEditor, {
    attachTo: document.body,
    props: { modelValue: '<p>Hello world</p>', ...props },
  })
  await flushPromises()
  wrapper.vm.editor?.commands.selectAll()
  await nextFrames()

  return wrapper
}

type Wrapper = Awaited<ReturnType<typeof mountEditor>>

/** The rows of the table in the last `v-model` value, as cell tag names or `read` of each cell; `[]` without a table. */
const tableRows = (wrapper: Wrapper, read = (cell: Element) => cell.tagName.toLowerCase()) => {
  const html = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as string
  const rows = new DOMParser().parseFromString(html, 'text/html').querySelectorAll('table tr')

  return [...rows].map((row) => [...row.children].map(read))
}

// jsdom has no layout: the bubble menus position themselves from the cursor's Range rects.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList
Range.prototype.getBoundingClientRect = () => new DOMRect()

afterEach(() => {
  document.body.innerHTML = ''
})

describe('RichTextEditor', () => {
  it('names the editing area with label, and follows a new label', async () => {
    const wrapper = await mountEditor()
    const textbox = () => wrapper.get('[role="textbox"]').attributes('aria-label')
    expect(textbox()).toBe('Rich text editor')

    await wrapper.setProps({ label: 'Description' })
    expect(textbox()).toBe('Description')
  })

  it('toggles bold from the toolbar and reflects the active state', async () => {
    const wrapper = await mountEditor()
    const bold = wrapper.get('button[aria-label="Bold"]')

    await bold.trigger('click')
    await nextFrames()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['<p><strong>Hello world</strong></p>'])
    expect(bold.attributes('data-active-state')).toBe('on')
    expect(bold.attributes('aria-pressed')).toBe('true')
    wrapper.unmount()
  })

  it('renders toolbar buttons with an overriding Button component', async () => {
    const wrapper = await mountEditor({ components: { Button: OwnButton } })
    const italic = wrapper.get('button[aria-label="Italic"]')

    expect(italic.classes()).toContain('own-button')
    expect(wrapper.find('.ttv-button').exists()).toBe(false)

    await italic.trigger('click')
    await nextFrames()

    expect(italic.classes()).toContain('own-button--active')
    wrapper.unmount()
  })

  it('toggles a blockquote from the toolbar', async () => {
    const wrapper = await mountEditor()

    await wrapper.get('button[aria-label="Blockquote"]').trigger('click')
    await nextFrames()

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('<blockquote><p>Hello world</p></blockquote>')
    wrapper.unmount()
  })

  it('toggles a blockquote and inserts a horizontal rule from the toolbar', async () => {
    const wrapper = await mountEditor()

    await wrapper.get('button[aria-label="Blockquote"]').trigger('click')
    await nextFrames()
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('<blockquote><p>Hello world</p></blockquote>')

    await wrapper.get('button[aria-label="Horizontal rule"]').trigger('click')
    await nextFrames()
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('<hr>')
    wrapper.unmount()
  })

  it('links the selection from the link popover', async () => {
    const wrapper = await mountEditor()

    await wrapper.get('button[aria-label="Link"]').trigger('click')
    await nextFrames()
    const input = document.querySelector<HTMLInputElement>('.ttv-link-input')!
    input.value = 'tiptap.dev'
    input.dispatchEvent(new Event('input'))
    input.form!.requestSubmit()
    await nextFrames()

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('href="https://tiptap.dev">Hello world</a>')
    expect(wrapper.get('button[aria-label="Link"]').attributes('data-active-state')).toBe('on')
    wrapper.unmount()
  })

  it('renders the text style menus and the image button by default, without extensions passed in', async () => {
    const plain = await mountEditor()

    expect(plain.find('button[aria-label="Text color"]').exists()).toBe(true)
    expect(plain.find('button[aria-label="Background color"]').exists()).toBe(true)
    expect(plain.find('button[aria-label="Font family: Default"]').exists()).toBe(true)
    expect(plain.find('button[aria-label="Insert image"]').exists()).toBe(true)
    plain.unmount()
  })

  it('inserts an image from the default upload as a data URL', async () => {
    const wrapper = await mountEditor({ toolbar: ['image'] })
    const input = wrapper.get('input[type="file"]')

    Object.defineProperty(input.element, 'files', { value: [new File(['x'], 'truck.png', { type: 'image/png' })] })
    await input.trigger('change')

    await vi.waitFor(() => expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('<img src="data:image/png;base64,eA==" alt="truck.png">'))
    wrapper.unmount()
  })

  it('uploads the chosen file and inserts the returned url as an image', async () => {
    const wrapper = await mountEditor({ uploadImage: async () => '/uploads/truck.png' })
    const input = wrapper.get('input[type="file"]')

    expect(wrapper.get('button[aria-label="Insert image"]').attributes('disabled')).toBeUndefined()

    Object.defineProperty(input.element, 'files', { value: [new File(['x'], 'truck.png', { type: 'image/png' })] })
    await input.trigger('change')
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('<img src="/uploads/truck.png" alt="truck.png">')
    wrapper.unmount()
  })

  it('drops images from the content without the image item', async () => {
    const wrapper = await mountEditor({ modelValue: '<p>Hello</p><img src="/truck.png">', toolbar: ['bold'] })

    expect(wrapper.vm.editor!.getHTML()).toBe('<p>Hello</p>')
    wrapper.unmount()
  })

  it("uses an own Image extension instead of the image item's one", async () => {
    const wrapper = await mountEditor({
      modelValue: '<img src="/truck.png">',
      extensions: [Image.configure({ HTMLAttributes: { class: 'own-image' } })],
      toolbar: ['image'],
    })

    expect(wrapper.vm.editor!.getHTML()).toContain('<img class="own-image" src="/truck.png">')
    wrapper.unmount()
  })

  it('applies a custom color from the color picker', async () => {
    const wrapper = await mountEditor()
    const picker = wrapper.findAll('input[type="color"]')[0]!

    await picker.setValue('#123456')
    await nextFrames()

    expect(wrapper.vm.editor?.getAttributes('textStyle').color).toBe('#123456')
    wrapper.unmount()
  })

  it('aligns text from the toolbar', async () => {
    const wrapper = await mountEditor()
    const right = wrapper.get('button[aria-label="Align right"]')

    await right.trigger('click')
    await nextFrames()

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('text-align: right')
    expect(right.attributes('aria-pressed')).toBe('true')
    wrapper.unmount()
  })

  it('renders only the requested toolbar items, in default order and without empty groups', async () => {
    const wrapper = await mountEditor({ toolbar: ['italic', 'bold', 'alignCenter'] })
    const labels = wrapper.findAll('.ttv-toolbar button').map((button) => button.attributes('aria-label'))

    expect(labels).toEqual(['Bold', 'Italic', 'Align center'])
    expect(wrapper.findAll('.ttv-toolbar .ttv-separator')).toHaveLength(1)
    wrapper.unmount()
  })

  it('hides the toolbar when no items are requested', async () => {
    const wrapper = await mountEditor({ toolbar: [] })

    expect(wrapper.find('.ttv-toolbar').exists()).toBe(false)
    wrapper.unmount()
  })

  it('drops the extensions of hidden items, so their shortcuts and formatting are gone too', async () => {
    const wrapper = await mountEditor({ modelValue: '<p><strong>Hello</strong> world</p>', toolbar: ['italic', 'alignCenter'] })
    const editor = wrapper.vm.editor!
    const loaded = (name: string) => editor.extensionManager.extensions.some((extension) => extension.name === name)

    expect(editor.getHTML()).toBe('<p>Hello world</p>')
    expect(loaded('bold')).toBe(false)
    expect(loaded('undoRedo')).toBe(false)
    expect(loaded('italic')).toBe(true)
    expect(editor.commands.setTextAlign('right')).toBe(false)
    expect(editor.commands.setTextAlign('center')).toBe(true)
    wrapper.unmount()
  })

  it('renders a nested layout as given, with own items between the built-in ones', async () => {
    const Shout = Extension.create({ name: 'shout' })
    const ShoutButton = defineComponent({ setup: () => () => h('button', { type: 'button', 'aria-label': 'Shout' }) })
    const wrapper = await mountEditor({ toolbar: [['italic', { name: 'shout', component: ShoutButton, extensions: [Shout] }], [OwnButton]] })
    const labels = wrapper.findAll('.ttv-toolbar button').map((button) => button.attributes('aria-label') ?? button.classes()[0])

    expect(labels).toEqual(['Italic', 'Shout', 'own-button'])
    expect(wrapper.findAll('.ttv-toolbar .ttv-separator')).toHaveLength(1)
    expect(wrapper.vm.editor!.extensionManager.extensions.some(({ name }) => name === 'shout')).toBe(true)
    wrapper.unmount()
  })

  it('drops a group whose items are all unavailable, with its separator', async () => {
    const wrapper = await mountEditor({ toolbar: [[{ component: OwnButton, isAvailable: () => false }], ['bold']] })

    expect(wrapper.findAll('.ttv-toolbar button').map((button) => button.attributes('aria-label'))).toEqual(['Bold'])
    expect(wrapper.find('.ttv-toolbar .ttv-separator').exists()).toBe(false)
    wrapper.unmount()
  })
})

describe('list menus', () => {
  // Without the paragraph StarterKit's TrailingNode adds after a list at the end.
  const html = (wrapper: Wrapper) => (wrapper.emitted('update:modelValue')?.at(-1)?.[0] as string).replace(/<p><\/p>$/, '')
  const items = () => [...document.querySelectorAll<HTMLElement>('.ttv-menu-item')]
  const openStyles = async (wrapper: Wrapper, cursor = 3, label = 'Ordered list') => {
    wrapper.vm.editor!.commands.setTextSelection(cursor)
    await nextFrames()
    await wrapper.get(`button[aria-label="${label}"]`).trigger('keydown', { key: 'Enter' })
    await nextFrames()
  }
  const choose = async (label: string) => {
    items()
      .find((item) => item.textContent!.includes(label))!
      .click()
    await nextFrames()
  }

  it('lists the five styles with a marker preview, marking the current one', async () => {
    const wrapper = await mountEditor({ modelValue: '<ol type="A"><li><p>Hello</p></li></ol>', toolbar: ['orderedList'] })
    await openStyles(wrapper)

    expect(items().map((item) => [item.querySelector('.ttv-list-style-marker')?.textContent, item.textContent, item.dataset.activeState])).toEqual([
      ['1.', '1.Numbers', 'off'],
      ['a.', 'a.Lowercase letters', 'off'],
      ['A.', 'A.Uppercase letters', 'on'],
      ['i.', 'i.Lowercase Roman numerals', 'off'],
      ['I.', 'I.Uppercase Roman numerals', 'off'],
    ])
    wrapper.unmount()
  })

  it('marks the active list kind on its one button, which opens the menu', async () => {
    const wrapper = await mountEditor({ modelValue: '<ol><li><p>Hello</p></li></ol>', toolbar: ['bulletList', 'orderedList'] })
    wrapper.vm.editor!.commands.setTextSelection(3)
    await nextFrames()

    expect(
      wrapper.findAll('.ttv-toolbar button').map((button) => [button.attributes('aria-label'), button.attributes('aria-haspopup'), button.attributes('data-active-state')]),
    ).toEqual([
      ['Bullet list', 'menu', 'off'],
      ['Ordered list', 'menu', 'on'],
    ])
    wrapper.unmount()
  })

  it("marks a nested list's level default as current when it has no style of its own", async () => {
    const wrapper = await mountEditor({ modelValue: '<ol><li><p>one</p><ol><li><p>two</p></li></ol></li></ol>', toolbar: ['orderedList'] })
    await openStyles(wrapper, 11)

    expect(items().map((item) => item.dataset.activeState)).toEqual(['off', 'on', 'off', 'off', 'off'])
    wrapper.unmount()
  })

  it('removes the list when choosing its current style', async () => {
    const wrapper = await mountEditor({ modelValue: '<ol><li><p>Hello</p></li></ol>', toolbar: ['orderedList'] })
    await openStyles(wrapper)
    await choose('Numbers')

    expect(html(wrapper)).toBe('<p>Hello</p>')
    wrapper.unmount()
  })

  it.each([
    ['in an ordered list', '<ol><li><p>Hello</p></li></ol>'],
    ['outside a list', '<p>Hello</p>'],
    ['in a bullet list', '<ul><li><p>Hello</p></li></ul>'],
  ])('sets the chosen style %s', async (_, modelValue) => {
    const wrapper = await mountEditor({ modelValue, toolbar: ['bulletList', 'orderedList'] })
    await openStyles(wrapper)
    await choose('Lowercase Roman numerals')

    expect(html(wrapper)).toBe('<ol type="i" style="list-style-type: lower-roman;"><li><p>Hello</p></li></ol>')
    wrapper.unmount()
  })

  it('writes the numbers style on a nested list, so it does not fall back to its level', async () => {
    const wrapper = await mountEditor({ modelValue: '<ol type="I"><li><p>one</p><ol><li><p>two</p></li></ol></li></ol>', toolbar: ['orderedList'] })
    await openStyles(wrapper, 11)
    await choose('Numbers')

    expect(html(wrapper)).toBe('<ol type="I" style="list-style-type: upper-roman;"><li><p>one</p><ol type="1" style="list-style-type: decimal;"><li><p>two</p></li></ol></li></ol>')
    wrapper.unmount()
  })

  it('keeps loaded list styles, including CSS ones from Word and Google Docs', async () => {
    const wrapper = await mountEditor({
      modelValue: '<ol type="a"><li><p>a</p></li></ol><ol style="list-style-type: upper-roman"><li><p>b</p></li></ol>',
      toolbar: ['orderedList'],
    })

    expect(wrapper.vm.editor!.getHTML()).toBe('<ol type="a" style="list-style-type: lower-alpha;"><li><p>a</p></li></ol><ol type="I" style="list-style-type: upper-roman;"><li><p>b</p></li></ol><p></p>')
    wrapper.unmount()
  })

  it('renders the menu button with an overriding Button component', async () => {
    const wrapper = await mountEditor({ toolbar: ['orderedList'], components: { Button: OwnButton } })
    const buttons = wrapper.findAll('.ttv-toolbar button')

    expect(buttons.map((button) => [button.attributes('aria-label'), button.attributes('title'), button.classes('own-button')])).toEqual([
      ['Ordered list', 'Ordered list (Ctrl+Shift+7)', true],
    ])
    wrapper.unmount()
  })

  it('falls back to a toggle button with an own ordered list that lacks the style attribute', async () => {
    const OwnOrderedList = OrderedList.extend({ addAttributes: () => ({}) })
    const wrapper = await mountEditor({ toolbar: ['orderedList'], extensions: [OwnOrderedList] })
    const button = wrapper.get('.ttv-toolbar button')

    expect([button.attributes('aria-label'), button.attributes('aria-haspopup')]).toEqual(['Ordered list', undefined])
    await button.trigger('click')
    await nextFrames()
    expect(html(wrapper)).toBe('<ol><li><p>Hello world</p></li></ol>')
    wrapper.unmount()
  })

  describe('bullet list', () => {
    const openBulletStyles = (wrapper: Wrapper) => openStyles(wrapper, 3, 'Bullet list')

    it('lists disc, circle and square with a marker preview, marking the current one', async () => {
      const wrapper = await mountEditor({ modelValue: '<ul style="list-style-type: circle"><li><p>Hello</p></li></ul>', toolbar: ['bulletList'] })
      await openBulletStyles(wrapper)

      expect(items().map((item) => [item.querySelector('.ttv-list-style-marker')?.textContent, item.textContent, item.dataset.activeState])).toEqual([
        ['•', '•Disc', 'off'],
        ['◦', '◦Circle', 'on'],
        ['▪', '▪Square', 'off'],
      ])
      wrapper.unmount()
    })

    it.each([
      ['in a bullet list', '<ul><li><p>Hello</p></li></ul>'],
      ['outside a list', '<p>Hello</p>'],
      ['in an ordered list', '<ol type="a"><li><p>Hello</p></li></ol>'],
    ])('sets the chosen style %s', async (_, modelValue) => {
      const wrapper = await mountEditor({ modelValue, toolbar: ['bulletList', 'orderedList'] })
      await openBulletStyles(wrapper)
      await choose('Square')

      expect(html(wrapper)).toBe('<ul style="list-style-type: square;"><li><p>Hello</p></li></ul>')
      wrapper.unmount()
    })

    it('keeps loaded list styles', async () => {
      const wrapper = await mountEditor({
        modelValue: '<ul style="list-style-type: square"><li><p>a</p></li></ul><ul style="list-style-type: disc"><li><p>b</p></li></ul>',
        toolbar: ['bulletList'],
      })

      expect(wrapper.vm.editor!.getHTML()).toBe(
        '<ul style="list-style-type: square;"><li><p>a</p></li></ul><ul style="list-style-type: disc;"><li><p>b</p></li></ul><p></p>',
      )
      wrapper.unmount()
    })

    it('keeps a style Google Docs puts on the first list item', async () => {
      const wrapper = await mountEditor({
        modelValue: '<ul><li style="list-style-type: square"><p>a</p></li><li style="list-style-type: square"><p>b</p></li></ul>',
        toolbar: ['bulletList'],
      })

      expect(wrapper.vm.editor!.getHTML()).toBe('<ul style="list-style-type: square;"><li><p>a</p></li><li><p>b</p></li></ul><p></p>')
      wrapper.unmount()
    })

    it('falls back to a toggle button with an own bullet list that lacks the style attribute', async () => {
      const wrapper = await mountEditor({ toolbar: ['bulletList'], extensions: [BulletList] })

      expect(wrapper.findAll('.ttv-toolbar button').map((button) => button.attributes('aria-label'))).toEqual(['Bullet list'])
      wrapper.unmount()
    })
  })
})

describe('font size toolbar item', () => {
  const trigger = (wrapper: Wrapper) => wrapper.get('button[aria-label^="Font size:"]')
  const html = (wrapper: Wrapper) => wrapper.emitted('update:modelValue')?.at(-1)?.[0]

  const choose = async (wrapper: Wrapper, label: string) => {
    await trigger(wrapper).trigger('keydown', { key: 'Enter' })
    await nextFrames()
    const items = [...document.querySelectorAll<HTMLElement>('.ttv-menu-item')]
    items.find((item) => item.textContent?.trim() === label)!.click()
    await nextFrames()

    return items.map((item) => item.textContent?.trim())
  }

  it('is in the default toolbar right after the font family dropdown', async () => {
    const wrapper = await mountEditor()
    const labels = wrapper.findAll('.ttv-toolbar button').map((button) => button.attributes('aria-label'))

    expect(labels[labels.indexOf('Font family: Default') + 1]).toBe('Font size: Default')
    wrapper.unmount()
  })

  it('sets a preset size on the selection and removes it with Default', async () => {
    const wrapper = await mountEditor({ toolbar: ['fontSize'] })

    await choose(wrapper, '24')
    expect(html(wrapper)).toBe('<p><span style="font-size: 24px;">Hello world</span></p>')
    expect(trigger(wrapper).text()).toBe('24')

    await choose(wrapper, 'Default')
    expect(html(wrapper)).toBe('<p>Hello world</p>')
    expect(trigger(wrapper).attributes('aria-label')).toBe('Font size: Default')
    wrapper.unmount()
  })

  it('shows the raw value of a size that is not a preset', async () => {
    const wrapper = await mountEditor({ modelValue: '<p><span style="font-size: 13px">Hello world</span></p>', toolbar: ['fontSize'] })

    expect(trigger(wrapper).attributes('aria-label')).toBe('Font size: 13px')
    wrapper.unmount()
  })

  it('offers own sizes in any CSS unit', async () => {
    const sizes = [{ label: 'Small', value: '0.8rem' }, { label: 'Large', value: '14pt' }]
    const wrapper = await mountEditor({ toolbar: [[{ ...TOOLBAR_ITEMS.fontSize, props: { sizes } }]] })

    expect(await choose(wrapper, 'Large')).toEqual(['Default', 'Small', 'Large'])
    expect(html(wrapper)).toBe('<p><span style="font-size: 14pt;">Hello world</span></p>')
    expect(trigger(wrapper).text()).toBe('Large')
    wrapper.unmount()
  })

  it('renders with an overriding Button component', async () => {
    const wrapper = await mountEditor({ toolbar: ['fontSize'], components: { Button: OwnButton } })

    expect(trigger(wrapper).classes()).toContain('own-button')
    wrapper.unmount()
  })

  it('loads no font size extension without the font size item', async () => {
    const wrapper = await mountEditor({ modelValue: '<p><span style="font-size: 13px">Hello</span></p>', toolbar: ['fontFamily'] })

    expect(wrapper.vm.editor!.extensionManager.extensions.some(({ name }) => name === 'fontSize')).toBe(false)
    expect(wrapper.vm.editor!.getHTML()).not.toContain('font-size')
    wrapper.unmount()
  })
})

describe('table toolbar item', () => {
  const picker = () => document.querySelector<HTMLElement>('.ttv-table-picker')!
  const cell = (row: number, col: number) => picker().querySelector<HTMLElement>(`[data-row="${row}"][data-col="${col}"]`)!
  const sizeLabel = () => document.querySelector('.ttv-table-picker-label')?.textContent

  const openPicker = async (wrapper: Wrapper) => {
    await wrapper.get('button[aria-label="Insert table"]').trigger('click')
    await nextFrames()
  }

  it('is in the default toolbar after horizontal rule, hard break and image', async () => {
    const wrapper = await mountEditor()
    const labels = wrapper.findAll('.ttv-toolbar-group').at(-1)!.findAll('button').map((button) => button.attributes('aria-label'))

    expect(labels).toEqual(['Horizontal rule', 'Hard break', 'Insert image', 'Insert table'])
    wrapper.unmount()
  })

  it('inserts a table of the size under the pointer, with a header row and the cursor in the first cell', async () => {
    const wrapper = await mountEditor({ toolbar: ['table'] })

    await openPicker(wrapper)
    cell(3, 4).dispatchEvent(new Event('pointerenter'))
    await nextFrames()
    expect(sizeLabel()).toBe('3 × 4')

    cell(3, 4).click()
    await nextFrames()

    expect(tableRows(wrapper)).toEqual([['th', 'th', 'th', 'th'], ...Array(2).fill(['td', 'td', 'td', 'td'])])
    expect(picker()).toBeNull()
    wrapper.vm.editor!.commands.insertContent('Name')
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toMatch(/<table[^]*?<th[^>]*>Name<\/th>/)
    wrapper.unmount()
  })

  it('inserts a table of the size chosen with the arrow keys and Enter', async () => {
    const wrapper = await mountEditor({ toolbar: ['table'] })
    const press = async (key: string) => {
      picker().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      await nextFrames()
    }

    await openPicker(wrapper)
    expect(sizeLabel()).toBe('1 × 1')
    await press('ArrowDown')
    await press('ArrowDown')
    await press('ArrowRight')
    await press('ArrowLeft')
    await press('ArrowRight')
    expect(sizeLabel()).toBe('3 × 2')
    await press('Enter')

    expect(tableRows(wrapper)).toEqual([['th', 'th'], ['td', 'td'], ['td', 'td']])
    wrapper.unmount()
  })

  it('is disabled with the cursor inside a table', async () => {
    const wrapper = await mountEditor({ modelValue: '<table><tr><th>a</th></tr><tr><td>b</td></tr></table>', toolbar: ['table'] })
    const button = wrapper.get('button[aria-label="Insert table"]')

    wrapper.vm.editor!.commands.setTextSelection(3)
    await nextFrames()
    expect(button.attributes('disabled')).toBeDefined()

    wrapper.vm.editor!.commands.setTextSelection(wrapper.vm.editor!.state.doc.content.size)
    await nextFrames()
    expect(button.attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('loads no table extensions without the table item', async () => {
    const wrapper = await mountEditor({ modelValue: '<table><tr><td>Cell</td></tr></table>', toolbar: ['bold'] })

    expect(wrapper.vm.editor!.getHTML()).toBe('<p>Cell</p>')
    expect(wrapper.vm.editor!.extensionManager.extensions.some(({ name }) => name.startsWith('table'))).toBe(false)
    wrapper.unmount()
  })
})

describe('column resizing', () => {
  const TABLE = '<table><tr><th>a</th><th>b</th></tr><tr><td>c</td><td>d</td></tr></table>'
  const handle = () => document.querySelector('.column-resize-handle')

  /** Moves the pointer onto the right border of the first header cell. jsdom has no layout, so the cell gets a box. */
  const hoverBorder = async (wrapper: Wrapper) => {
    const { view } = wrapper.vm.editor!
    const th = view.dom.querySelector('th')!

    th.getBoundingClientRect = () => new DOMRect(0, 0, 100, 20)
    view.posAtCoords = () => ({ pos: 3, inside: 2, affinity: 1 })
    th.dispatchEvent(new MouseEvent('mousemove', { clientX: 98, clientY: 10, bubbles: true }))
    await nextFrames()
  }

  it('shows a resize handle and cursor on a column border, and keeps the dragged width in the v-model', async () => {
    const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'] })

    await hoverBorder(wrapper)
    expect(handle()).not.toBeNull()
    expect(wrapper.vm.editor!.view.dom.classList).toContain('resize-cursor')

    handle()!.parentElement!.dispatchEvent(new MouseEvent('mousedown', { clientX: 98, bubbles: true }))
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 248, buttons: 1 }))
    window.dispatchEvent(new MouseEvent('mouseup', { clientX: 248 }))
    await nextFrames()

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toMatch(/<th colwidth="150" width="150">a<\/th>[^]*<td colwidth="150" width="150">c<\/td>/)
    wrapper.unmount()
  })

  it('keeps column widths through a round trip of the v-model HTML', async () => {
    const html = '<table><tr><td colwidth="120"><p>a</p></td><td colwidth="80"><p>b</p></td></tr></table>'
    const first = await mountEditor({ modelValue: html, toolbar: ['table'] })
    const saved = first.vm.editor!.getHTML()
    first.unmount()

    const second = await mountEditor({ modelValue: saved, toolbar: ['table'] })

    expect(saved).toContain('<col style="width: 120px;"><col style="width: 80px;">')
    expect(second.vm.editor!.getHTML()).toBe(saved)
    second.unmount()
  })

  it('shows no resize handle with an own Table extension that turns resizing off', async () => {
    const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'], extensions: [Table.configure({ resizable: false })] })

    await hoverBorder(wrapper)
    expect(handle()).toBeNull()
    wrapper.unmount()
  })

  it('shows no resize handle in a read-only editor', async () => {
    const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'], editable: false })

    await hoverBorder(wrapper)
    expect(handle()).toBeNull()
    wrapper.unmount()
  })
})

describe('link bubble menu', () => {

  // "Visit " = 1–7, "Tiptap" (linked) = 7–13
  const LINKED = '<p>Visit <a href="https://tiptap.dev">Tiptap</a> today</p>'

  const bubble = () => document.querySelector<HTMLElement>('.ttv-link-bubble')
  const bubbleButton = (label: string) => bubble()!.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!

  /** Focuses the editor, then puts a collapsed cursor at `pos` (collapsed: the plugin debounces ranges by 250 ms). */
  const placeCursor = async (wrapper: Wrapper, pos = 9) => {
    const editor = wrapper.vm.editor!
    editor.view.focus()
    editor.commands.setTextSelection(pos)
    await nextFrames()
  }

  const submitUrl = async (url: string) => {
    const input = bubble()!.querySelector<HTMLInputElement>('.ttv-link-input')!
    input.value = url
    input.dispatchEvent(new Event('input'))
    input.form!.requestSubmit()
    await nextFrames()
  }

  it('shows the href with edit and remove, inside the root but outside the content', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    const menu = bubble()!
    expect(menu.querySelector('a.ttv-link-href')?.getAttribute('href')).toBe('https://tiptap.dev')
    expect(menu.querySelector('button[aria-label="Edit link"]')).not.toBeNull()
    expect(menu.querySelector('button[aria-label="Remove link"]')).not.toBeNull()
    expect(menu.closest('.ttv-root')).not.toBeNull()
    expect(menu.closest('.ttv-content')).toBeNull()
    wrapper.unmount()
  })

  it('stays hidden while the cursor is outside a link', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper, 3)

    expect(bubble()).toBeNull()
    wrapper.unmount()
  })

  it('is only rendered when the link toolbar item is visible', async () => {
    const withLink = await mountEditor()
    expect(withLink.findComponent(LinkBubbleMenu).exists()).toBe(true)
    withLink.unmount()

    const withoutLink = await mountEditor({ toolbar: ['bold'] })
    expect(withoutLink.findComponent(LinkBubbleMenu).exists()).toBe(false)
    withoutLink.unmount()
  })

  it('edits the link and returns to the preview', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    bubbleButton('Edit link').click()
    await nextFrames()
    const input = bubble()!.querySelector<HTMLInputElement>('.ttv-link-input')!
    expect(input.value).toBe('https://tiptap.dev')
    expect(document.activeElement).toBe(input)

    await submitUrl('vuejs.org')

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('href="https://vuejs.org">Tiptap</a>')
    expect(bubble()!.querySelector('.ttv-link-input')).toBeNull()
    expect(bubble()!.querySelector('a.ttv-link-href')?.getAttribute('href')).toBe('https://vuejs.org')
    wrapper.unmount()
  })

  it('keeps the form open when the url is refused', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    bubbleButton('Edit link').click()
    await nextFrames()
    await submitUrl('javascript:alert(1)')

    expect(bubble()!.querySelector<HTMLInputElement>('.ttv-link-input')?.value).toBe('javascript:alert(1)')
    expect(wrapper.vm.editor!.getHTML()).toContain('href="https://tiptap.dev"')
    wrapper.unmount()
  })

  it('leaves edit mode on Escape and focuses the editor', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    bubbleButton('Edit link').click()
    await nextFrames()
    bubble()!.querySelector('.ttv-link-input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextFrames()

    expect(wrapper.vm.editor!.view.hasFocus()).toBe(true)
    expect(bubble()!.querySelector('.ttv-link-input')).toBeNull()
    wrapper.unmount()
  })

  it('removes the whole link', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    bubbleButton('Remove link').click()
    await nextFrames()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['<p>Visit Tiptap today</p>'])
    wrapper.unmount()
  })

  it('hides when focus moves from the menu to outside the editor', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    bubbleButton('Edit link').focus()
    await nextFrames()
    expect(bubble()).not.toBeNull()

    document.body.appendChild(document.createElement('button')).focus()
    await nextFrames()

    expect(bubble()).toBeNull()
    wrapper.unmount()
  })

  it('hides when focus moves from the editor to a toolbar button', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)
    expect(bubble()).not.toBeNull()

    wrapper.get<HTMLButtonElement>('button[aria-label="Bold"]').element.focus()
    await nextFrames()

    expect(bubble()).toBeNull()
    wrapper.unmount()
  })

  it('stays open in edit mode after clicking Edit', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    const edit = bubbleButton('Edit link')
    edit.focus()
    edit.click()
    await nextFrames()

    expect(document.activeElement).toBe(bubble()?.querySelector('.ttv-link-input'))
    wrapper.unmount()
  })
})

describe('table bubble menu', () => {

  // The cells' text: "a" 4, "b" 9, "c" 15, "d" 20; "after" from 25.
  const TABLE = '<table><tr><th>a</th><th>b</th></tr><tr><td>c</td><td>d</td></tr></table><p>after</p>'

  const bubble = () => document.querySelector<HTMLElement>('.ttv-table-bubble')
  const bubbleButton = (label: string) => bubble()!.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!

  const placeCursor = async (wrapper: Wrapper, pos: number) => {
    const editor = wrapper.vm.editor!
    editor.view.focus()
    editor.commands.setTextSelection(pos)
    await nextFrames()
  }

  it('shows with the cursor inside a table and hides once it leaves', async () => {
    const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'] })

    await placeCursor(wrapper, 15)
    expect(bubble()).not.toBeNull()

    await placeCursor(wrapper, 26)
    expect(bubble()).toBeNull()
    wrapper.unmount()
  })

  it('is not rendered without the table item and never shows in a read-only editor', async () => {
    const withoutTable = await mountEditor({ modelValue: TABLE, toolbar: ['bold'] })
    expect(withoutTable.findComponent(TableBubbleMenu).exists()).toBe(false)
    withoutTable.unmount()

    const readOnly = await mountEditor({ modelValue: TABLE, toolbar: ['table'], editable: false })
    await placeCursor(readOnly, 15)
    expect(bubble()).toBeNull()
    readOnly.unmount()
  })

  it.each([
    ['Add row above', [['a', 'b'], ['', ''], ['c', 'd']]],
    ['Add row below', [['a', 'b'], ['c', 'd'], ['', '']]],
    ['Delete row', [['a', 'b']]],
    ['Add column left', [['', 'a', 'b'], ['', 'c', 'd']]],
    ['Add column right', [['a', '', 'b'], ['c', '', 'd']]],
    ['Delete column', [['b'], ['d']]],
    ['Delete table', []],
  ])('%s at the cursor and updates the v-model', async (label, rows) => {
    const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'] })
    await placeCursor(wrapper, 15)

    bubbleButton(label).click()
    await nextFrames()

    expect(tableRows(wrapper, (cell) => cell.textContent!)).toEqual(rows)
    wrapper.unmount()
  })

  it('toggles the current row into a header row and back, and shows it as active', async () => {
    const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'] })
    await placeCursor(wrapper, 15)
    const toggle = () => bubbleButton('Header row')

    expect(toggle().getAttribute('aria-pressed')).toBe('false')
    toggle().click()
    await nextFrames()
    expect(tableRows(wrapper)).toEqual([['th', 'th'], ['th', 'th']])
    expect(toggle().getAttribute('aria-pressed')).toBe('true')

    toggle().click()
    await nextFrames()
    expect(tableRows(wrapper)).toEqual([['th', 'th'], ['td', 'td']])
    expect(toggle().getAttribute('aria-pressed')).toBe('false')
    wrapper.unmount()
  })

  it('turns a row with only some header cells into a header row', async () => {
    const wrapper = await mountEditor({ modelValue: '<table><tr><th>a</th><td>b</td></tr></table>', toolbar: ['table'] })
    await placeCursor(wrapper, 9)

    bubbleButton('Header row').click()
    await nextFrames()

    expect(tableRows(wrapper)).toEqual([['th', 'th']])
    wrapper.unmount()
  })

  it('disables merge or split in a single, unmerged cell', async () => {
    const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'] })
    await placeCursor(wrapper, 15)

    expect(bubbleButton('Merge or split cells').disabled).toBe(true)
    wrapper.unmount()
  })

  it('is anchored to the top centre of the table, not to the cursor', async () => {
    const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'] })
    const { dom } = wrapper.vm.editor!.view
    // Boxes for jsdom, which has no layout: the table, and the scroll container and viewport that would otherwise hide the menu.
    dom.querySelector('.tableWrapper')!.getBoundingClientRect = () => new DOMRect(40, 200, 300, 80)
    dom.parentElement!.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 1000)
    const size = { clientWidth: { value: 1000, configurable: true }, clientHeight: { value: 1000, configurable: true } }
    Object.defineProperties(dom.parentElement, size)
    Object.defineProperties(document.documentElement, size)
    onTestFinished(() => Object.keys(size).forEach((key) => delete (document.documentElement as unknown as Record<string, unknown>)[key]))
    const position = () => [bubble()!.style.left, bubble()!.style.top]

    await placeCursor(wrapper, 4)
    const first = position()
    await placeCursor(wrapper, 20)

    // Centred over the table (40 + 300 / 2), minus half the menu's width, which is 0 in jsdom.
    expect(first).toEqual(['190px', '194px'])
    expect(position()).toEqual(first)
    wrapper.unmount()
  })

  it('stays open after clicking one of its buttons', async () => {
    const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'] })
    await placeCursor(wrapper, 15)

    const button = bubbleButton('Add row below')
    button.focus()
    button.click()
    await nextFrames()

    expect(bubble()).not.toBeNull()
    wrapper.unmount()
  })

  it('hides when focus moves outside the editor and the menu', async () => {
    const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'] })
    await placeCursor(wrapper, 15)

    document.body.appendChild(document.createElement('button')).focus()
    await nextFrames()

    expect(bubble()).toBeNull()
    wrapper.unmount()
  })

  it('shows together with the link bubble menu on a link inside a table', async () => {
    const wrapper = await mountEditor({ modelValue: '<table><tr><td><a href="https://tiptap.dev">Tiptap</a></td></tr></table>', toolbar: ['link', 'table'] })
    await placeCursor(wrapper, 6)

    expect(document.querySelector('.ttv-link-bubble')).not.toBeNull()
    expect(bubble()).not.toBeNull()
    wrapper.unmount()
  })

  describe('cell properties', () => {
    const popover = () => document.querySelector<HTMLElement>('.ttv-cell-properties')
    const control = (label: string) => popover()!.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!
    const pressed = (...labels: string[]) => labels.map((label) => control(label).getAttribute('aria-pressed'))
    const openPopover = async () => {
      bubbleButton('Cell properties').click()
      await nextFrames()
    }
    const click = async (label: string) => {
      control(label).click()
      await nextFrames()
    }
    const styles = (wrapper: Wrapper) => tableRows(wrapper, (cell) => [(cell as HTMLElement).style.backgroundColor, (cell as HTMLElement).style.verticalAlign].join('|'))

    it('sets and removes the background color of the current cell, and shows it as active', async () => {
      const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'] })
      await placeCursor(wrapper, 16)
      await openPopover()

      expect(pressed('Blue', 'No color')).toEqual(['false', 'true'])
      await click('Blue')
      expect(styles(wrapper)).toEqual([['|', '|'], ['rgb(219, 234, 254)|', '|']])
      expect(pressed('Blue', 'No color')).toEqual(['true', 'false'])

      await click('No color')
      expect(styles(wrapper)).toEqual([['|', '|'], ['|', '|']])
      expect(popover()).not.toBeNull()
      wrapper.unmount()
    })

    it('sets a custom background color from the color picker, and shows it as active', async () => {
      const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'] })
      await placeCursor(wrapper, 16)
      await openPopover()
      const picker = popover()!.querySelector<HTMLInputElement>('input[type="color"]')!
      const showPicker = vi.fn()
      picker.showPicker = showPicker

      expect(pressed('Custom color')).toEqual(['false'])
      await click('Custom color')
      expect(showPicker).toHaveBeenCalled()

      picker.value = '#123456'
      picker.dispatchEvent(new Event('change'))
      await nextFrames()

      expect(styles(wrapper)).toEqual([['|', '|'], ['rgb(18, 52, 86)|', '|']])
      expect(pressed('Custom color', 'No color')).toEqual(['true', 'false'])
      expect(picker.value).toBe('#123456')
      wrapper.unmount()
    })

    it('sets the vertical alignment of the current cell, writing no style for top', async () => {
      const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'] })
      await placeCursor(wrapper, 16)
      await openPopover()

      expect(pressed('Align top', 'Align middle', 'Align bottom')).toEqual(['true', 'false', 'false'])
      await click('Align middle')
      expect(styles(wrapper)).toEqual([['|', '|'], ['|middle', '|']])
      expect(pressed('Align top', 'Align middle', 'Align bottom')).toEqual(['false', 'true', 'false'])

      await click('Align top')
      expect(styles(wrapper)).toEqual([['|', '|'], ['|', '|']])
      wrapper.unmount()
    })

    it("keeps loaded colors and alignment, header cells included, and shows the current cell's as active", async () => {
      const modelValue = '<table><tr><th style="background-color: #fee2e2; vertical-align: bottom">a</th><th>b</th></tr></table>'
      const wrapper = await mountEditor({ modelValue, toolbar: ['table'] })
      await placeCursor(wrapper, 4)
      await openPopover()

      expect(pressed('Red', 'Align bottom')).toEqual(['true', 'true'])
      await placeCursor(wrapper, 9)
      await openPopover()
      expect(pressed('Red', 'No color', 'Align top')).toEqual(['false', 'true', 'true'])
      await click('Align middle')
      expect(styles(wrapper)).toEqual([['rgb(254, 226, 226)|bottom', '|middle']])
      wrapper.unmount()
    })

    it('moves focus into the popover, with labelled controls rendered with an own Button', async () => {
      const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'], components: { Button: OwnButton } })
      await placeCursor(wrapper, 16)
      await openPopover()

      const buttons = [...popover()!.querySelectorAll('button')]
      expect(popover()!.contains(document.activeElement)).toBe(true)
      expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
        'Gray', 'Brown', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Pink', 'Red', 'No color', 'Custom color', 'Align top', 'Align middle', 'Align bottom',
      ])
      expect(buttons.every((button) => button.title === button.getAttribute('aria-label') && button.classList.contains('own-button'))).toBe(true)
      wrapper.unmount()
    })

    it('hides the button with own cell extensions that lack the properties', async () => {
      const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'], extensions: [TableCell, TableHeader] })
      await placeCursor(wrapper, 16)

      expect(bubble()!.querySelector('button[aria-label="Cell properties"]')).toBeNull()
      wrapper.unmount()
    })
  })

  it('gives every button a tooltip and an accessible name, rendered with an own Button', async () => {
    const wrapper = await mountEditor({ modelValue: TABLE, toolbar: ['table'], components: { Button: OwnButton } })
    await placeCursor(wrapper, 15)

    const buttons = [...bubble()!.querySelectorAll('button')]
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Add row above',
      'Add row below',
      'Delete row',
      'Add column left',
      'Add column right',
      'Delete column',
      'Merge or split cells',
      'Header row',
      'Cell properties',
      'Delete table',
    ])
    expect(buttons.every((button) => button.title === button.getAttribute('aria-label') && button.classList.contains('own-button'))).toBe(true)
    wrapper.unmount()
  })
})

describe('subscript and superscript', () => {
  const lastHtml = (wrapper: Wrapper) => wrapper.emitted('update:modelValue')?.at(-1)?.[0]

  it.each([
    ['Subscript', 'sub', '⌘,'],
    ['Superscript', 'sup', '⌘.'],
  ])('toggles %s from its button, shows it as active and shows its shortcut', async (label, tag, shortcut) => {
    const wrapper = await mountEditor({ components: { Button: OwnButton } })
    const button = wrapper.get(`button[aria-label="${label}"]`)

    await button.trigger('click')
    await nextFrames()

    expect(lastHtml(wrapper)).toBe(`<p><${tag}>Hello world</${tag}></p>`)
    expect(button.classes()).toContain('own-button--active')
    expect(button.attributes('title')).toMatch(new RegExp(`^${label} \\((${shortcut}|Ctrl\\+${shortcut.at(-1)})\\)$`))

    await button.trigger('click')
    await nextFrames()

    expect(lastHtml(wrapper)).toBe('<p>Hello world</p>')
    wrapper.unmount()
  })

  it('toggles subscript with Mod-, and superscript with Mod-.', async () => {
    const wrapper = await mountEditor()
    const press = async (key: string) => {
      wrapper.vm.editor!.view.dom.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey: true, bubbles: true }))
      await nextFrames()
    }

    await press(',')
    expect(lastHtml(wrapper)).toBe('<p><sub>Hello world</sub></p>')

    await press('.')
    expect(lastHtml(wrapper)).toBe('<p><sup>Hello world</sup></p>')
    wrapper.unmount()
  })

  it('turns the other off when turning one on', async () => {
    const wrapper = await mountEditor()
    const subscript = wrapper.get('button[aria-label="Subscript"]')
    const superscript = wrapper.get('button[aria-label="Superscript"]')

    await subscript.trigger('click')
    await superscript.trigger('click')
    await nextFrames()

    expect(lastHtml(wrapper)).toBe('<p><sup>Hello world</sup></p>')
    expect(subscript.attributes('aria-pressed')).toBe('false')
    expect(superscript.attributes('aria-pressed')).toBe('true')

    await subscript.trigger('click')
    await nextFrames()

    expect(lastHtml(wrapper)).toBe('<p><sub>Hello world</sub></p>')
    wrapper.unmount()
  })

  it('sits in the default marks group after code and before link', async () => {
    const wrapper = await mountEditor()
    const labels = wrapper.findAll('.ttv-toolbar button').map((button) => button.attributes('aria-label'))

    expect(labels.slice(labels.indexOf('Bold'), labels.indexOf('Bold') + 7)).toEqual([
      'Bold',
      'Italic',
      'Underline',
      'Strike',
      'Code',
      'Subscript',
      'Superscript',
    ])
    expect(labels[labels.indexOf('Superscript') + 1]).toMatch(/link/i)
    wrapper.unmount()
  })

  it('loads neither extension without its item, dropping its formatting', async () => {
    const wrapper = await mountEditor({ modelValue: '<p>H<sub>2</sub>O m<sup>2</sup></p>', toolbar: ['bold', 'superscript'] })
    const loaded = (name: string) => wrapper.vm.editor!.extensionManager.extensions.some((extension) => extension.name === name)

    expect(loaded('subscript')).toBe(false)
    expect(loaded('superscript')).toBe(true)
    expect(wrapper.vm.editor!.getHTML()).toBe('<p>H2O m<sup>2</sup></p>')
    wrapper.unmount()
  })
})

describe('heading menu', () => {
  const trigger = (wrapper: Wrapper) => wrapper.get('button[aria-label="Heading"]')
  const triggerIcon = (wrapper: Wrapper) => trigger(wrapper).find('svg').classes().find((name) => name.startsWith('lucide-'))
  const menuItems = () => [...document.querySelectorAll<HTMLElement>('.ttv-menu-item')]

  const openMenu = async (wrapper: Wrapper) => {
    await trigger(wrapper).trigger('keydown', { key: 'Enter' })
    await nextFrames()

    return menuItems()
  }

  const placeCursor = async (wrapper: Wrapper, pos: number) => {
    wrapper.vm.editor!.commands.setTextSelection(pos)
    await nextFrames()
  }

  it('lists Paragraph above the heading levels and turns a heading back into a paragraph', async () => {
    const wrapper = await mountEditor({ modelValue: '<h2>Hello world</h2>' })
    await placeCursor(wrapper, 3)
    const items = await openMenu(wrapper)

    expect(items.map((item) => item.querySelector('span')!.textContent)).toEqual(['Paragraph', 'Heading 1', 'Heading 2', 'Heading 3', 'Heading 4'])
    expect(items[0]!.querySelector('svg')!.classList.contains('lucide-pilcrow')).toBe(true)
    expect(items[0]!.querySelector('kbd')!.textContent).toBe('Ctrl+Alt+0')
    expect(items[0]!.dataset.activeState).toBe('off')
    expect(items[2]!.dataset.activeState).toBe('on')

    items[0]!.click()
    await nextFrames()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['<p>Hello world</p><p></p>'])
    wrapper.unmount()
  })

  it('marks Paragraph active in a paragraph', async () => {
    const wrapper = await mountEditor()
    await placeCursor(wrapper, 3)

    expect((await openMenu(wrapper))[0]!.dataset.activeState).toBe('on')
    wrapper.unmount()
  })

  it('turns the current block into a paragraph with Mod-Alt-0', async () => {
    const wrapper = await mountEditor({ modelValue: '<h2>Hello world</h2>' })
    await placeCursor(wrapper, 3)

    wrapper.vm.editor!.view.dom.dispatchEvent(new KeyboardEvent('keydown', { key: '0', code: 'Digit0', ctrlKey: true, altKey: true, bubbles: true }))
    await nextFrames()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['<p>Hello world</p><p></p>'])
    wrapper.unmount()
  })

  it('shows the current block type on the trigger', async () => {
    const wrapper = await mountEditor({ modelValue: '<h2>Title</h2><p>Text</p><pre><code>code</code></pre>' })

    await placeCursor(wrapper, 2)
    expect(triggerIcon(wrapper)).toBe('lucide-heading-2')
    await placeCursor(wrapper, 9)
    expect(triggerIcon(wrapper)).toBe('lucide-pilcrow')
    await placeCursor(wrapper, 15)
    expect(triggerIcon(wrapper)).toBe('lucide-letter-h')
    wrapper.unmount()
  })

  it('shows only the heading levels with the paragraph prop off', async () => {
    const wrapper = await mountEditor({ toolbar: [[{ ...TOOLBAR_ITEMS.heading, props: { paragraph: false } }]] })

    expect((await openMenu(wrapper)).map((item) => item.querySelector('span')!.textContent)).toEqual(['Heading 1', 'Heading 2', 'Heading 3', 'Heading 4'])
    wrapper.unmount()
  })
})
