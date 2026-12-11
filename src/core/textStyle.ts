import type {} from '@tiptap/extension-text-style'
import { defineAction } from './action'

/** `textStyle` attributes added by the text-style extension of the same name (`Color`, `BackgroundColor`, `FontFamily`). */
export type TextStyleAttribute = 'color' | 'backgroundColor' | 'fontFamily'

export interface TextStyleOption {
  label: string
  value: string
}

/** Applies a value to the selection, or removes the attribute for `null`. */
export const textStyleAction = (attribute: TextStyleAttribute, label: string) =>
  defineAction<string | null>({
    label,
    isAvailable: (editor) =>
      !!editor.schema.marks.textStyle && editor.extensionManager.extensions.some((extension) => extension.name === attribute),
    can: (editor) => editor.can().setMark('textStyle'),
    getValue: (editor) => editor.getAttributes('textStyle')[attribute] ?? undefined,
    run: (editor, value) => editor.chain().focus().setMark('textStyle', { [attribute]: value }).removeEmptyTextStyle().run(),
  })
