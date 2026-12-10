import type { Editor } from '@tiptap/core'
import { canSetTextStyle, getTextStyle, isTextStyleInSchema, setTextStyle, type TextStyleOption } from './textStyle'

export type ColorType = 'color' | 'backgroundColor'

export type ColorOption = TextStyleOption

export const COLOR_LABELS: Record<ColorType, string> = { color: 'Text color', backgroundColor: 'Background color' }

const palette = (values: string[]): ColorOption[] =>
  ['Gray', 'Brown', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Pink', 'Red'].map((label, i) => ({ label, value: values[i]! }))

export const DEFAULT_COLORS: Record<ColorType, ColorOption[]> = {
  color: palette(['#6b7280', '#92400e', '#ea580c', '#ca8a04', '#16a34a', '#2563eb', '#9333ea', '#db2777', '#dc2626']),
  backgroundColor: palette(['#f3f4f6', '#f5e6d3', '#ffedd5', '#fef9c3', '#dcfce7', '#dbeafe', '#f3e8ff', '#fce7f3', '#fee2e2']),
}

export const isColorInSchema = (editor: Editor, type: ColorType) => isTextStyleInSchema(editor, type)

export const canSetColor = (editor: Editor, type: ColorType) => canSetTextStyle(editor, type)

export const getActiveColor = (editor: Editor, type: ColorType) => getTextStyle(editor, type)

/** Applies `value` to the selection, or removes the color when `value` is `null`. */
export const setColor = (editor: Editor, type: ColorType, value: string | null) => setTextStyle(editor, type, value)
