import { textStyleAction, type TextStyleOption } from './textStyle'

export type FontFamilyOption = TextStyleOption

export const DEFAULT_FONT_FAMILIES: FontFamilyOption[] = [
  { label: 'Sans serif', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Serif', value: 'Georgia, Times New Roman, serif' },
  { label: 'Monospace', value: 'Courier New, Courier, monospace' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Trebuchet', value: 'Trebuchet MS, sans-serif' },
]

export const fontFamilyAction = textStyleAction('fontFamily', 'Font family')
