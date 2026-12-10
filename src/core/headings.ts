import type { Editor } from '@tiptap/core'

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export const isHeadingInSchema = (editor: Editor) => !!editor.schema.nodes.heading

export const canToggleHeading = (editor: Editor, level: HeadingLevel) =>
  editor.isEditable && isHeadingInSchema(editor) && editor.can().toggleHeading({ level })

export const isHeadingActive = (editor: Editor, level?: HeadingLevel) =>
  level ? editor.isActive('heading', { level }) : editor.isActive('heading')

export const toggleHeading = (editor: Editor, level: HeadingLevel) =>
  canToggleHeading(editor, level) && editor.chain().focus().toggleHeading({ level }).run()
