import type { Editor } from '@tiptap/core'
import { canSetTextStyle, getTextStyle, isTextStyleInSchema, setTextStyle, type TextStyleOption } from './textStyle'

export type FontFamilyOption = TextStyleOption

export const DEFAULT_FONT_FAMILIES: FontFamilyOption[] = [
  { label: 'Sans serif', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Serif', value: 'Georgia, Times New Roman, serif' },
  { label: 'Monospace', value: 'Courier New, Courier, monospace' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Trebuchet', value: 'Trebuchet MS, sans-serif' },
]

export const isFontFamilyInSchema = (editor: Editor) => isTextStyleInSchema(editor, 'fontFamily')

export const canSetFontFamily = (editor: Editor) => canSetTextStyle(editor, 'fontFamily')

export const getActiveFontFamily = (editor: Editor) => getTextStyle(editor, 'fontFamily')

/** Applies `value` to the selection, or restores the default font when `value` is `null`. */
export const setFontFamily = (editor: Editor, value: string | null) => setTextStyle(editor, 'fontFamily', value)
