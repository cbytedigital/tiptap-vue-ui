import { Extension } from '@tiptap/core'
import Image from '@tiptap/extension-image'
import { Table } from '@tiptap/extension-table'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import SimpleEditor from '../src/components/SimpleEditor.vue'
import LinkBubbleMenu from '../src/components/LinkBubbleMenu.vue'

const nextFrames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

const OwnButton = defineComponent({
  props: { active: Boolean },
  setup: (props, { slots }) => () => h('button', { type: 'button', class: ['own-button', { 'own-button--active': props.active }] }, slots.default?.()),
})

const mountEditor = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(SimpleEditor, {
    attachTo: document.body,
    props: { modelValue: '<p>Hello world</p>', ...props },
  })
  await flushPromises()
  wrapper.vm.editor?.commands.selectAll()
  await nextFrames()

  return wrapper
}

type Wrapper = Awaited<ReturnType<typeof mountEditor>>

afterEach(() => {
  document.body.innerHTML = ''
})

describe('SimpleEditor', () => {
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

  it('toggles lists and inserts a horizontal rule from the toolbar', async () => {
    const wrapper = await mountEditor()

    await wrapper.get('button[aria-label="Ordered list"]').trigger('click')
    await nextFrames()
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('<ol><li><p>Hello world</p></li></ol>')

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

describe('table toolbar item', () => {
  const picker = () => document.querySelector<HTMLElement>('.ttv-table-picker')!
  const cell = (row: number, col: number) => picker().querySelector<HTMLElement>(`[data-row="${row}"][data-col="${col}"]`)!
  const sizeLabel = () => document.querySelector('.ttv-table-picker-label')?.textContent

  const openPicker = async (wrapper: Wrapper) => {
    await wrapper.get('button[aria-label="Insert table"]').trigger('click')
    await nextFrames()
  }

  /** The rows of the table in the last `v-model` value, as cell tag names. */
  const tableRows = (wrapper: Wrapper) => {
    const html = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as string
    const rows = new DOMParser().parseFromString(html, 'text/html').querySelectorAll('table tr')

    return [...rows].map((row) => [...row.children].map((child) => child.tagName.toLowerCase()))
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
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toMatch(/<table[^]*?<th[^>]*><p>Name<\/p><\/th>/)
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

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toMatch(/<th colwidth="150"><p>a<\/p><\/th>[^]*<td colwidth="150"><p>c<\/p><\/td>/)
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
  // jsdom has no layout: the plugin positions the bubble from the cursor's Range rects.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = () => new DOMRect()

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
