import type { Editor } from '@tiptap/core'

const BLOCK =
  /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|BR|CENTER|DD|DIV|DL|DT|FIGCAPTION|FIGURE|FOOTER|H[1-6]|HEADER|HR|LI|MAIN|NAV|OL|P|PRE|SECTION|TABLE|TBODY|TD|TFOOT|TH|THEAD|TR|UL)$/
const isBlock = (node: Node | null) => !!node && BLOCK.test(node.nodeName)
// A run of whitespace with a line break: the formatting of the source, not content. Not `\s`, which takes `&nbsp;` too.
const BREAK = /[ \t\r\f]*\n[ \t\r\n\f]*/g
const LEADING_BREAK = new RegExp(`^${BREAK.source}`)
const TRAILING_BREAK = new RegExp(`${BREAK.source}$`)
const BLANK = /^[ \t\r\n\f]*$/

const parse = (html: string) => {
  const template = document.createElement('template')
  template.innerHTML = html
  return template.content
}

const serialize = (fragment: DocumentFragment) => {
  // A template keeps its content in an inert document. In any other element, `<img onerror>` runs before Tiptap filters the HTML.
  const template = document.createElement('template')
  template.content.append(fragment)
  return template.innerHTML
}

const nodes = (root: Node, filter: number) => {
  const walker = document.createTreeWalker(root, filter)
  const found: Node[] = []
  while (walker.nextNode()) found.push(walker.currentNode)
  return found
}

/**
 * Prepares stored HTML for the editor, which keeps whitespace: drops the whitespace a browser would not show, such as the
 * indentation of formatted HTML, and comments, so they don't become text or empty paragraphs. Leaves `<pre>` alone.
 */
export const prepareHTML = (html: string) => {
  if (!html.includes('\n') && !html.includes('<!--')) return html

  const fragment = parse(html)
  nodes(fragment, NodeFilter.SHOW_COMMENT).forEach((comment) => (comment as Comment).remove())
  fragment.normalize()

  for (const text of nodes(fragment, NodeFilter.SHOW_TEXT) as Text[]) {
    if (text.parentElement?.closest('pre')) continue

    const { previousSibling, nextSibling, parentNode } = text
    const startsLine = !previousSibling ? isBlock(parentNode) || parentNode === fragment : isBlock(previousSibling)
    const endsLine = !nextSibling ? isBlock(parentNode) || parentNode === fragment : isBlock(nextSibling)
    let value = text.data
    if (startsLine) value = value.replace(LEADING_BREAK, '')
    if (endsLine) value = value.replace(TRAILING_BREAK, '')
    value = value.replace(BREAK, ' ')

    if (!value || (BLANK.test(value) && (isBlock(previousSibling) || isBlock(nextSibling)))) text.remove()
    else text.data = value
  }

  return serialize(fragment)
}

/** The editor's HTML, with a table cell that holds just a plain paragraph saved as the paragraph's content, as CKEditor does. */
export const getEditorHTML = (editor: Editor) => {
  const html = editor.getHTML()
  if (!html.includes('<td') && !html.includes('<th')) return html

  const fragment = parse(html)
  for (const cell of fragment.querySelectorAll('td, th')) {
    const [paragraph] = cell.children
    if (cell.childNodes.length === 1 && paragraph?.tagName === 'P' && !paragraph.attributes.length) paragraph.replaceWith(...paragraph.childNodes)
  }

  return serialize(fragment)
}
