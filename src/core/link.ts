import type { Editor } from '@tiptap/core'

export const isLinkInSchema = (editor: Editor) => !!editor.schema.marks.link

export const canSetLink = (editor: Editor) => editor.isEditable && isLinkInSchema(editor) && editor.can().setMark('link')

export const getActiveLink = (editor: Editor): string | undefined => editor.getAttributes('link').href ?? undefined

/** Prefixes `https://` unless the value has a scheme or is relative (`/`, `#`, `?`). */
export const normalizeHref = (value: string) => {
  const href = value.trim()

  return !href || /^([a-z][\w+.-]*:|[/#?])/i.test(href) ? href : `https://${href}`
}

/**
 * Links the selection, or the whole link around the cursor, to `href`; removes the link when `href` is empty.
 * With a bare cursor outside a link the href is inserted as linked text.
 */
export const setLink = (editor: Editor, value: string | null) => {
  const href = normalizeHref(value ?? '')

  if (!canSetLink(editor) || (href && !editor.can().setLink({ href }))) {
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
}
