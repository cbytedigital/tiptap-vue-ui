import type { Editor } from '@tiptap/core'

export const BLOCKQUOTE_SHORTCUT = 'Mod-Shift-b'

export const isBlockquoteInSchema = (editor: Editor) => !!editor.schema.nodes.blockquote

export const canToggleBlockquote = (editor: Editor) =>
  editor.isEditable && isBlockquoteInSchema(editor) && editor.can().toggleBlockquote()

export const isBlockquoteActive = (editor: Editor) => editor.isActive('blockquote')

export const toggleBlockquote = (editor: Editor) =>
  canToggleBlockquote(editor) && editor.chain().focus().toggleBlockquote().run()
