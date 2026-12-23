import { expect, it, vi } from 'vitest'
import { prepareHTML } from '../src/core/html'

// jsdom does not run event handlers of images, so this checks where the HTML ends up: only a template's document is inert.
it('handles unfiltered HTML only inside templates, where event handlers do not run', () => {
  const createElement = vi.spyOn(document, 'createElement')

  expect(prepareHTML('<p>a</p>\n<img src="x" onerror="alert(1)"><!-- b -->')).toBe('<p>a</p><img src="x" onerror="alert(1)">')
  expect(new Set(createElement.mock.calls.map(([tag]) => tag))).toEqual(new Set(['template']))
  createElement.mockRestore()
})
