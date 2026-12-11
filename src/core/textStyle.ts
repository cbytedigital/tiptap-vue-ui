import type {} from '@tiptap/extension-text-style'
import { defineAction } from './action'

export type TextStyleAttribute = 'color' | 'backgroundColor' | 'fontFamily' | 'fontSize'

export interface TextStyleOption {
  label: string
  value: string
}

export const textStyleAction = (attribute: TextStyleAttribute, label: string) =>
  defineAction<string | null>({
    label,
    isAvailable: (editor) =>
      !!editor.schema.marks.textStyle && editor.extensionManager.extensions.some((extension) => extension.name === attribute),
    can: (editor) => editor.can().setMark('textStyle'),
    getValue: (editor) => editor.getAttributes('textStyle')[attribute] ?? undefined,
    run: (editor, value) => editor.chain().focus().setMark('textStyle', { [attribute]: value }).removeEmptyTextStyle().run(),
  })
