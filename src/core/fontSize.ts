import { textStyleAction, type TextStyleOption } from './textStyle'

export const DEFAULT_FONT_SIZES: TextStyleOption[] = [12, 14, 16, 18, 20, 24, 30, 36].map((size) => ({ label: `${size}`, value: `${size}px` }))

export const fontSizeAction = textStyleAction('fontSize', 'Font size')
