import type { Editor } from '@tiptap/core'
import type {} from '@tiptap/extension-text-style'

/** `textStyle` attributes added by the text-style extension of the same name (`Color`, `BackgroundColor`, `FontFamily`). */
export type TextStyleAttribute = 'color' | 'backgroundColor' | 'fontFamily'

export interface TextStyleOption {
  label: string
  value: string
}

export const isTextStyleInSchema = (editor: Editor, attribute: TextStyleAttribute) =>
  !!editor.schema.marks.textStyle && editor.extensionManager.extensions.some((extension) => extension.name === attribute)

export const canSetTextStyle = (editor: Editor, attribute: TextStyleAttribute) =>
  editor.isEditable && isTextStyleInSchema(editor, attribute) && editor.can().setMark('textStyle')

export const getTextStyle = (editor: Editor, attribute: TextStyleAttribute): string | undefined =>
  editor.getAttributes('textStyle')[attribute] ?? undefined

/** Applies `value` to the selection, or removes the attribute when `value` is `null`. */
export const setTextStyle = (editor: Editor, attribute: TextStyleAttribute, value: string | null) =>
  canSetTextStyle(editor, attribute) &&
  editor.chain().focus().setMark('textStyle', { [attribute]: value }).removeEmptyTextStyle().run()
