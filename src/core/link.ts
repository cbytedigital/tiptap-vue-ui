import { getMarkRange, type Editor } from '@tiptap/core'
import { defineAction } from './action'

/** Prefixes `https://` unless the value has a scheme or is relative (`/`, `#`, `?`). */
export const normalizeHref = (value: string) => {
  const href = value.trim()

  return !href || /^([a-z][\w+.-]*:|[/#?])/i.test(href) ? href : `https://${href}`
}

/**
 * Links the selection, or the whole link around the cursor, to the href; removes the link for an empty href or `null`.
 * With a bare cursor outside a link the href is inserted as linked text. Refuses unsafe hrefs such as `javascript:`.
 */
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

/**
 * The range of the link around the selection. Undefined when the selection leaves that link, and for a cursor
 * right before a link: `getMarkRange` matches there too, but `linkAction` would insert a new link instead of editing.
 */
export const getLinkRange = (editor: Editor) => {
  const { $from, to } = editor.state.selection
  const type = editor.schema.marks.link
  const range = type && editor.isActive('link') ? getMarkRange($from, type) : undefined

  return range && to <= range.to ? range : undefined
}

/** Whether the link bubble applies: an editable, focused editor with the selection inside one link. */
export const shouldShowLinkBubble = (editor: Editor) => editor.isEditable && editor.view.hasFocus() && !!getLinkRange(editor)
