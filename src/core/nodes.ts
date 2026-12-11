import type { Editor } from '@tiptap/core'

export type NodeName = 'blockquote' | 'codeBlock' | 'bulletList' | 'orderedList' | 'horizontalRule' | 'hardBreak'

const NODE_COMMANDS = {
  blockquote: 'toggleBlockquote',
  codeBlock: 'toggleCodeBlock',
  bulletList: 'toggleBulletList',
  orderedList: 'toggleOrderedList',
  horizontalRule: 'setHorizontalRule',
  hardBreak: 'setHardBreak',
} as const satisfies Record<NodeName, string>

export const NODE_SHORTCUTS: Partial<Record<NodeName, string>> = {
  blockquote: 'Mod-Shift-b',
  codeBlock: 'Mod-Alt-c',
  bulletList: 'Mod-Shift-8',
  orderedList: 'Mod-Shift-7',
  hardBreak: 'Shift-Enter',
}

export const NODE_LABELS: Record<NodeName, string> = {
  blockquote: 'Blockquote',
  codeBlock: 'Code block',
  bulletList: 'Bullet list',
  orderedList: 'Ordered list',
  horizontalRule: 'Horizontal rule',
  hardBreak: 'Hard break',
}

/** Toggle nodes wrap the selection and can be switched off again; the others are inserted. */
export const isToggleNode = (type: NodeName) => NODE_COMMANDS[type].startsWith('toggle')

export const isNodeInSchema = (editor: Editor, type: NodeName) => !!editor.schema.nodes[type]

export const canApplyNode = (editor: Editor, type: NodeName) =>
  editor.isEditable && isNodeInSchema(editor, type) && editor.can()[NODE_COMMANDS[type]]()

export const isNodeActive = (editor: Editor, type: NodeName) => isToggleNode(type) && editor.isActive(type)

/** Toggles a toggle node, inserts the others. */
export const applyNode = (editor: Editor, type: NodeName) =>
  canApplyNode(editor, type) && editor.chain().focus()[NODE_COMMANDS[type]]().run()
