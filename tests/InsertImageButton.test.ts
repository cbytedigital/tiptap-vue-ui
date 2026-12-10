import Image from '@tiptap/extension-image'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import InsertImageButton from '../playground/InsertImageButton.vue'
import SimpleEditor from '../src/components/SimpleEditor.vue'

describe('InsertImageButton from a consuming project', () => {
  it('uploads the chosen file and inserts the returned url as an image', async () => {
    const wrapper = mount(SimpleEditor, {
      attachTo: document.body,
      props: { modelValue: '<p>Hello</p>', extensions: [Image] },
      slots: { 'toolbar-end': () => h(InsertImageButton, { upload: async () => '/uploads/truck.png' }) },
    })
    await flushPromises()

    expect(wrapper.get('button[aria-label="Insert image"]').attributes('disabled')).toBeUndefined()

    const input = wrapper.get('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [new File(['x'], 'truck.png', { type: 'image/png' })] })
    await input.trigger('change')
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('<img src="/uploads/truck.png" alt="truck.png">')
    wrapper.unmount()
  })
})
