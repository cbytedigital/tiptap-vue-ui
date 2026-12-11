import type {} from '@tiptap/extension-text-align'
import { defineAction } from './action'

export type TextAlignment = 'left' | 'center' | 'right' | 'justify'

const SHORTCUTS: Record<TextAlignment, string> = {
  left: 'Mod-Shift-l',
  center: 'Mod-Shift-e',
  right: 'Mod-Shift-r',
  justify: 'Mod-Shift-j',
}

const LABELS: Record<TextAlignment, string> = { left: 'Align left', center: 'Align center', right: 'Align right', justify: 'Justify' }

/** Aligns the selected blocks. */
export const alignAction = (alignment: TextAlignment) =>
  defineAction({
    label: LABELS[alignment],
    shortcut: SHORTCUTS[alignment],
    isAvailable: (editor) => editor.extensionManager.extensions.some((extension) => extension.name === 'textAlign'),
    can: (editor) => editor.can().setTextAlign(alignment),
    isActive: (editor) => editor.isActive({ textAlign: alignment }),
    run: (editor) => editor.chain().focus().setTextAlign(alignment).run(),
  })
