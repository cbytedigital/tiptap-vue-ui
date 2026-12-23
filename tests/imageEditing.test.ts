import Image from '@tiptap/extension-image'
import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import RichTextEditor from '../src/components/RichTextEditor.vue'

const css = readFileSync('src/styles/style.css', 'utf8')
const IMAGE = '<p>Hello</p><img src="/truck.png" alt="IMG_2041.png"><p>World</p>'
// "Hello" is 1–6, so the image is at 7.
const IMAGE_POS = 7

const nextFrames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

let wrapper: ReturnType<typeof mount<typeof RichTextEditor>>

const editor = () => wrapper.vm.editor!
const html = () => wrapper.emitted('update:modelValue')?.at(-1)?.[0]
const image = () => wrapper.get<HTMLImageElement>('.ttv-content img').element
const menu = () => document.querySelector<HTMLElement>('.ttv-image-bubble')
const menuButton = (label: string) => menu()!.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!
const input = () => menu()!.querySelector<HTMLInputElement>('input[aria-label="Alt text"]')

const mountEditor = async (props: Record<string, unknown> = {}) => {
  wrapper = mount(RichTextEditor, { attachTo: document.body, props: { modelValue: IMAGE, ...props } })
  await flushPromises()
}

const selectImage = async (pos = IMAGE_POS) => {
  editor().view.focus()
  editor().commands.setNodeSelection(pos)
  // The menu's plugin debounces a selection that is not a cursor by 250 ms.
  await new Promise((resolve) => setTimeout(resolve, 300))
  await nextFrames()
}

const mountSelected = async (props?: Record<string, unknown>) => {
  await mountEditor(props)
  await selectImage()
}

const pointer = (type: string, corner: string, clientX = 0) =>
  wrapper
    .get(`[data-corner="${corner}"]`)
    .element.dispatchEvent(new PointerEvent(type, { clientX, pointerId: 1, isPrimary: true, bubbles: true, cancelable: true }))

const drag = (corner: string, distance: number) => {
  pointer('pointerdown', corner)
  pointer('pointermove', corner, distance)
}

const resize = (corner: string, distance: number) => {
  drag(corner, distance)
  pointer('pointerup', corner, distance)
}

const visibleHandles = () => wrapper.findAll('.ttv-image-handle').filter(({ element }) => getComputedStyle(element).display !== 'none').length

// jsdom has no layout and no pointer capture: a 200 × 100 image in a text column of 500.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList
Range.prototype.getBoundingClientRect = () => new DOMRect()
HTMLElement.prototype.setPointerCapture = () => {}

let size: [number, number]

beforeEach(() => {
  size = [200, 100]
  document.head.innerHTML = `<style>${css}</style><style>.tiptap { padding: 0 10px !important }</style>`
  vi.spyOn(HTMLImageElement.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, ...size))
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(520)
})

afterEach(() => {
  wrapper.unmount()
  vi.restoreAllMocks()
  document.head.innerHTML = ''
  document.body.innerHTML = ''
})

describe('resizing an image', () => {
  it.each([
    ['top-left', -60],
    ['bottom-left', -60],
    ['top-right', 60],
    ['bottom-right', 60],
  ])('follows the pointer from the %s and keeps the proportions, in one update', async (corner, distance) => {
    await mountSelected()
    drag(corner, distance)

    expect(image().style.width).toBe('260px')
    expect(html()).toBeUndefined()

    pointer('pointerup', corner, distance)

    expect(wrapper.emitted('update:modelValue')).toEqual([
      ['<p>Hello</p><img src="/truck.png" alt="IMG_2041.png" width="260" height="130"><p>World</p>'],
    ])
    expect(image().getAttribute('style')).toBeNull()
    expect(editor().state.selection.toJSON()).toEqual({ type: 'node', anchor: IMAGE_POS })
  })

  it('stays between the minimum and the width of the text', async () => {
    await mountSelected()

    resize('bottom-right', 9999)
    expect(html()).toContain('width="500" height="250"')

    resize('bottom-right', -9999)
    expect(html()).toContain('width="24" height="12"')
  })

  it('does not enlarge an image that is already below the minimum', async () => {
    size = [16, 16]
    await mountSelected()

    resize('bottom-right', -10)
    expect(html()).toBeUndefined()
  })

  it('shows the old size again after one undo', async () => {
    await mountSelected()
    resize('bottom-right', 60)
    resize('bottom-right', 100)
    expect(image().getAttribute('width')).toBe('300')

    editor().commands.undo()
    expect(image().getAttribute('width')).toBe('260')

    editor().commands.undo()
    expect(image().hasAttribute('width')).toBe(false)
    expect(html()).toBe(IMAGE)
  })

  it('changes nothing on a press without movement', async () => {
    await mountSelected()
    pointer('pointerdown', 'top-left')
    pointer('pointerup', 'top-left')

    expect(html()).toBeUndefined()
  })

  it.each([
    ['Escape', () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))],
    ['a cancelled pointer', () => pointer('pointercancel', 'bottom-right')],
  ])('restores the size on %s', async (_, cancel) => {
    await mountSelected()
    drag('bottom-right', 60)
    cancel()
    expect(image().style.width).toBe('')

    pointer('pointermove', 'bottom-right', 80)
    pointer('pointerup', 'bottom-right', 80)
    expect(image().style.width).toBe('')
    expect(html()).toBeUndefined()
  })

  it('shows and saves a percentage unchanged until the image is resized', async () => {
    const percentage = '<p>Hello</p><img src="/truck.png" width="50%">'
    await mountSelected({ modelValue: percentage })

    expect(editor().getHTML()).toContain('<img src="/truck.png" width="50%">')
    expect(image().parentElement!.style.width).toBe('50%')

    drag('bottom-right', 60)
    pointer('pointercancel', 'bottom-right')
    expect(image().parentElement!.style.width).toBe('50%')

    resize('bottom-right', 60)
    expect(html()).toContain('width="260" height="130"')
    expect(image().parentElement!.style.width).toBe('')
  })

  it('shows handles only on a selected image in an editable editor', async () => {
    await mountEditor({ editable: false })
    editor().commands.setNodeSelection(IMAGE_POS)
    expect(visibleHandles()).toBe(0)
    resize('bottom-right', 60)
    expect(html()).toBeUndefined()

    await wrapper.setProps({ editable: true })
    expect(visibleHandles()).toBe(4)

    await wrapper.setProps({ editable: false })
    expect(visibleHandles()).toBe(0)

    await wrapper.setProps({ editable: true })
    editor().commands.setTextSelection(2)
    expect(visibleHandles()).toBe(0)
  })
})

describe('image bubble menu', () => {
  const submit = async (value: string) => {
    menuButton('Edit alt text').click()
    await nextFrames()
    input()!.value = value
    input()!.dispatchEvent(new Event('input'))
    input()!.form!.requestSubmit()
    await nextFrames()
  }

  it('shows the alt text of the selected image and hides once the selection leaves it', async () => {
    await mountEditor()
    expect(menu()).toBeNull()

    await selectImage()
    expect(menu()!.querySelector('.ttv-image-alt')!.textContent).toBe('IMG_2041.png')

    editor().commands.setTextSelection(2)
    await nextFrames()
    expect(menu()).toBeNull()
  })

  it('saves the trimmed alt text, keeps the other attributes and returns to the selected image', async () => {
    await mountSelected({ modelValue: '<p>Hello</p><img src="/truck.png" alt="a" title="Truck" width="100%"><p>World</p>' })
    menuButton('Edit alt text').click()
    await nextFrames()
    expect(input()!.value).toBe('a')
    expect(document.activeElement).toBe(input())

    input()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextFrames()
    await submit('  A red truck ')

    expect(html()).toContain('<img src="/truck.png" alt="A red truck" title="Truck" width="100%">')
    expect(menu()!.querySelector('.ttv-image-alt')!.textContent).toBe('A red truck')
    expect(editor().view.hasFocus()).toBe(true)
    expect(editor().state.selection.toJSON()).toEqual({ type: 'node', anchor: IMAGE_POS })
  })

  it('saves a cleared alt text as an empty attribute', async () => {
    await mountSelected()
    await submit(' ')

    expect(html()).toContain('<img src="/truck.png" alt="">')
    expect(menu()!.querySelector('.ttv-image-alt')!.textContent).toBe('No alt text')
  })

  it('leaves the alt text alone on Escape and focuses the editor', async () => {
    await mountSelected()
    menuButton('Edit alt text').click()
    await nextFrames()
    input()!.value = 'Changed'
    input()!.dispatchEvent(new Event('input'))
    input()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextFrames()

    expect(input()).toBeNull()
    expect(html()).toBeUndefined()
    expect(editor().view.hasFocus()).toBe(true)
  })

  it('returns to the default view when another image is selected', async () => {
    await mountSelected({ modelValue: '<p>Hello</p><img src="/a.png" alt="a"><img src="/b.png" alt="b">' })
    menuButton('Edit alt text').click()
    await nextFrames()

    await selectImage(IMAGE_POS + 1)
    expect(input()).toBeNull()
    expect(menu()!.querySelector('.ttv-image-alt')!.textContent).toBe('b')
  })

  it('removes the image', async () => {
    await mountSelected()
    menuButton('Remove image').click()

    expect(html()).toBe('<p>Hello</p><p>World</p>')
  })

  it('never shows in a read-only editor', async () => {
    await mountSelected({ editable: false })
    expect(menu()).toBeNull()
  })

  it('is not rendered without the image item', async () => {
    await mountEditor({ toolbar: ['bold'] })
    expect(wrapper.findComponent({ name: 'ImageBubbleMenu' }).exists()).toBe(false)
  })

  it('works with an own Image extension, which replaces the resizing', async () => {
    await mountSelected({ extensions: [Image] })
    expect(wrapper.find('.ttv-image-handle').exists()).toBe(false)

    await submit('A red truck')
    expect(html()).toContain('alt="A red truck"')
  })
})
