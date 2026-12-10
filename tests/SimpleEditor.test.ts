import Image from '@tiptap/extension-image'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import SimpleEditor from '../src/components/SimpleEditor.vue'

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

  it('renders the text style menus by default and the image button only with the Image extension', async () => {
    const plain = await mountEditor()

    expect(plain.find('button[aria-label="Text color"]').exists()).toBe(true)
    expect(plain.find('button[aria-label="Background color"]').exists()).toBe(true)
    expect(plain.find('button[aria-label="Font family: Default"]').exists()).toBe(true)
    expect(plain.find('button[aria-label="Insert image"]').exists()).toBe(false)
    plain.unmount()
  })

  it('uploads the chosen file and inserts the returned url as an image', async () => {
    const wrapper = await mountEditor({ extensions: [Image], uploadImage: async () => '/uploads/truck.png' })
    const input = wrapper.get('input[type="file"]')

    expect(wrapper.get('button[aria-label="Insert image"]').attributes('disabled')).toBeUndefined()

    Object.defineProperty(input.element, 'files', { value: [new File(['x'], 'truck.png', { type: 'image/png' })] })
    await input.trigger('change')
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('<img src="/uploads/truck.png" alt="truck.png">')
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
})
