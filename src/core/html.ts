import type { Editor } from '@tiptap/core'

const BLOCK =
  /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|BR|CENTER|DD|DIV|DL|DT|FIGCAPTION|FIGURE|FOOTER|H[1-6]|HEADER|HR|LI|MAIN|NAV|OL|P|PRE|SECTION|TABLE|TBODY|TD|TFOOT|TH|THEAD|TR|UL)$/
const isBlock = (node: Node | null) => !!node && BLOCK.test(node.nodeName)
// A block that takes its own lines: not `<br>`, which is part of the running text.
const isOwnLine = (node: Node | null) => isBlock(node) && node!.nodeName !== 'BR'
// Not `\s`, which takes `&nbsp;` too. Matches whole runs, without looking for the line break: that would take quadratic time.
const WHITESPACE = /[ \t\r\n\f]+/g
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
    // A run with a line break is the formatting of the source, not content.
    const value = text.data.replace(WHITESPACE, (run, offset: number) => {
      if (!run.includes('\n')) return run

      return (startsLine && !offset) || (endsLine && offset + run.length === text.length) ? '' : ' '
    })

    if (!value || (BLANK.test(value) && (isOwnLine(previousSibling) || isOwnLine(nextSibling)))) text.remove()
    else text.data = value
  }

  return serialize(fragment)
}

const indent = (parent: Node, depth: number) => {
  const children = [...parent.childNodes]
  if (parent.nodeName === 'PRE' || !children.some(isOwnLine)) return

  // Only where prepareHTML removes the break again. Next to a space in the text, that would take the space along.
  const canBreak = (before?: Node, after?: Node) =>
    (isOwnLine(before ?? null) || isOwnLine(after ?? null) || ((!before || !after) && (isBlock(parent) || !depth))) &&
    !(before instanceof Text && /\s$/.test(before.data)) &&
    !(after instanceof Text && /^\s/.test(after.data))
  const lineBreak = (level: number) => `\n${'  '.repeat(level)}`

  children.forEach((child, index) => {
    indent(child, depth + 1)
    if ((index || depth) && canBreak(children[index - 1], child)) parent.insertBefore(new Text(lineBreak(depth)), child)
  })
  if (depth && canBreak(children.at(-1))) parent.appendChild(new Text(lineBreak(depth - 1)))
}

/** Puts blocks on their own, indented lines, to read the HTML. {@link prepareHTML} turns it back into the same document. */
export const indentHTML = (html: string) => {
  const fragment = parse(html)
  indent(fragment, 0)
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
