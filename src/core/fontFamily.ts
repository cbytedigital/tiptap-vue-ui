import { textStyleAction, type TextStyleOption } from './textStyle'

export type FontFamilyOption = TextStyleOption

export const DEFAULT_FONT_FAMILIES: FontFamilyOption[] = [
  { label: 'Sans serif', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Serif', value: 'Georgia, Times New Roman, serif' },
  { label: 'Monospace', value: 'Courier New, Courier, monospace' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Trebuchet', value: 'Trebuchet MS, sans-serif' },
]

/** Applies a font family to the selection, or restores the default font for `null`. */
export const fontFamilyAction = textStyleAction('fontFamily', 'Font family')
