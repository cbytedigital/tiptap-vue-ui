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

describe('table styles', () => {
  /** The background colors of the elements matching `selector` in `html`, in the given color scheme. */
  const backgrounds = (scheme: string, html: string, selector: string) => {
    document.head.innerHTML = `<style>${css}</style>`
    document.body.innerHTML = `<div class="ttv-root" data-color-scheme="${scheme}"><div class="ttv-content">${html}</div></div>`

    return [...document.querySelectorAll(selector)].map((element) => getComputedStyle(element).backgroundColor)
  }

  it('colors the column resize handle with the focus ring in both color schemes', () => {
    const handleColor = (scheme: string) =>
      backgrounds(scheme, '<table><tr><td><p>a</p><div class="column-resize-handle"></div></td></tr></table>', '.column-resize-handle')[0]

    expect([handleColor('light'), handleColor('dark')]).toEqual(['rgb(41, 82, 204)', 'rgb(127, 156, 255)'])
  })

  it('highlights selected cells, header cells included, with the accent in both color schemes', () => {
    const selected = (scheme: string) =>
      backgrounds(scheme, '<table><tr><th class="selectedCell">a</th><td class="selectedCell">b</td></tr></table>', '.selectedCell')

    expect([selected('light'), selected('dark')]).toEqual([
      ['rgb(234, 240, 255)', 'rgb(234, 240, 255)'],
      ['rgb(35, 48, 90)', 'rgb(35, 48, 90)'],
    ])
  })

  it('shows the column-resize cursor while a handle is active', () => {
    const style = render('<div class="ProseMirror resize-cursor"><table><tr><td>a</td></tr></table></div>')

    expect(style('.resize-cursor').cursor).toBe('col-resize')
  })
})
