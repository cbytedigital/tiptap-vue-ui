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

  it("shows an ordered list's own style over its level's, telling lowercase from uppercase", () => {
    const style = render(`
      <ol id="o1" type="A"><li><ol id="o2" type="1"><li><ol id="o3" type="a"><li>
        <ol id="o4" type="I"><li><ol id="o5" type="i"><li>c</li></ol></li></ol>
      </li></ol></li></ol></li></ol>`)

    expect(['#o1', '#o2', '#o3', '#o4', '#o5'].map((id) => style(id).listStyleType)).toEqual([
      'upper-alpha',
      'decimal',
      'lower-alpha',
      'upper-roman',
      'lower-roman',
    ])
  })

  it("shows a bullet list's own style over its level's", () => {
    const style = render('<ul id="u1" style="list-style-type: square"><li><ul id="u2" style="list-style-type: disc"><li>c</li></ul></li></ul>')

    expect(['#u1', '#u2'].map((id) => style(id).listStyleType)).toEqual(['square', 'disc'])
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

  it("keeps a cell's own background over the header background and the selection highlight over both", () => {
    const html = `<table><tr><th style="background-color: #fee2e2">a</th><td class="selectedCell" style="background-color: #fee2e2">b</td></tr></table>`

    expect(backgrounds('dark', html, 'th, td')).toEqual(['rgb(254, 226, 226)', 'rgb(35, 48, 90)'])
  })

  it('gives text in a colored cell the light scheme text color, also in the dark scheme', () => {
    const colors = (scheme: string) => {
      backgrounds(scheme, '<table><tr><td style="background-color: #fee2e2">a</td><td>b</td><td class="selectedCell" style="background-color: #fee2e2">c</td></tr></table>', 'td')

      return [...document.querySelectorAll('td')].map((cell) => getComputedStyle(cell).color)
    }

    expect([colors('light'), colors('dark')]).toEqual([
      ['rgb(31, 35, 40)', 'rgb(31, 35, 40)', 'rgb(31, 35, 40)'],
      ['rgb(31, 35, 40)', 'rgb(230, 231, 234)', 'rgb(230, 231, 234)'],
    ])
  })

  it('shows the column-resize cursor while a handle is active', () => {
    const style = render('<div class="ProseMirror resize-cursor"><table><tr><td>a</td></tr></table></div>')

    expect(style('.resize-cursor').cursor).toBe('col-resize')
  })
})
