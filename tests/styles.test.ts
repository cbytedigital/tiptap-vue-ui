import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'

// Read from disk: Vitest turns CSS imports, `?raw` included, into empty strings.
const css = readFileSync('src/styles/style.css', 'utf8')

// A host like Tailwind 4: its reset lives in a layer ordered before `ttv`.
const HOST_RESET = '@layer base, ttv; @layer base { ul, ol { list-style: none; margin: 0; padding: 0 } }'

const render = (html: string) => {
  document.head.innerHTML = `<style>${HOST_RESET}</style><style>${css}</style>`
  document.body.innerHTML = `<div class="ttv-content">${html}</div>`

  return (selector: string) => getComputedStyle(document.querySelector(selector)!)
}

afterEach(() => {
  document.head.innerHTML = ''
})

describe('list styles', () => {
  it('keeps markers visible over a host reset and varies them per level', () => {
    const style = render(`
      <ul id="u1"><li><ul id="u2"><li><ul id="u3"><li>c</li></ul></li></ul></li></ul>
      <ol id="o1"><li><ol id="o2"><li><ol id="o3"><li>c</li></ol></li></ol></li></ol>`)

    expect(['#u1', '#u2', '#u3', '#o1', '#o2', '#o3'].map((id) => style(id).listStyleType)).toEqual([
      'disc',
      'circle',
      'square',
      'decimal',
      'lower-alpha',
      'lower-roman',
    ])
  })

  it('adds no extra spacing below nested lists', () => {
    const style = render('<ul id="outer"><li><p>a</p><ol id="inner"><li>b</li></ol></li></ul>')

    expect(style('#outer').marginBottom).not.toBe('0px')
    expect(style('#inner').marginBottom).toBe('0px')
  })
})
