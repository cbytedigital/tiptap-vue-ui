import { getMarkRange, type Editor } from '@tiptap/core'
import { defineAction } from './action'

export const normalizeHref = (value: string) => {
  const href = value.trim()

  return !href || /^([a-z][\w+.-]*:|[/#?])/i.test(href) ? href : `https://${href}`
}

export const linkAction = defineAction<string | null>({
  label: 'Link',
  isAvailable: (editor) => !!editor.schema.marks.link,
  can: (editor) => editor.can().setMark('link'),
  getValue: (editor) => editor.getAttributes('link').href ?? undefined,
  run: (editor, value) => {
    const href = normalizeHref(value ?? '')

    if (href && !editor.can().setLink({ href })) {
      return false
    }

    const chain = editor.chain().focus().extendMarkRange('link')

    if (!href) {
      return chain.unsetLink().run()
    }

    return (
      editor.state.selection.empty && !editor.isActive('link')
        ? chain.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] })
        : chain.setLink({ href })
    ).run()
  },
})

// Not for a cursor right before a link: getMarkRange matches there, but linkAction would insert a new link.
export const getLinkRange = (editor: Editor) => {
  const { $from, to } = editor.state.selection
  const type = editor.schema.marks.link
  const range = type && editor.isActive('link') ? getMarkRange($from, type) : undefined

  return range && to <= range.to ? range : undefined
}

export const shouldShowLinkBubble = (editor: Editor) => editor.isEditable && editor.view.hasFocus() && !!getLinkRange(editor)
