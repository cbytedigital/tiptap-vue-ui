import type { Editor } from '@tiptap/core'
import type {} from '@tiptap/extension-text-align'

export type TextAlignment = 'left' | 'center' | 'right' | 'justify'

export const TEXT_ALIGN_SHORTCUTS: Record<TextAlignment, string> = {
  left: 'Mod-Shift-l',
  center: 'Mod-Shift-e',
  right: 'Mod-Shift-r',
  justify: 'Mod-Shift-j',
}

export const TEXT_ALIGN_LABELS: Record<TextAlignment, string> = {
  left: 'Align left',
  center: 'Align center',
  right: 'Align right',
  justify: 'Justify',
}

export const isTextAlignInSchema = (editor: Editor) =>
  editor.extensionManager.extensions.some((extension) => extension.name === 'textAlign')

export const canSetTextAlign = (editor: Editor, alignment: TextAlignment) =>
  editor.isEditable && isTextAlignInSchema(editor) && editor.can().setTextAlign(alignment)

export const isTextAlignActive = (editor: Editor, alignment: TextAlignment) => editor.isActive({ textAlign: alignment })

export const setTextAlign = (editor: Editor, alignment: TextAlignment) =>
  canSetTextAlign(editor, alignment) && editor.chain().focus().setTextAlign(alignment).run()
