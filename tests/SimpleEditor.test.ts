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
})
