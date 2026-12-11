import { defineAction } from './action'

export type NodeName = 'blockquote' | 'codeBlock' | 'bulletList' | 'orderedList' | 'horizontalRule' | 'hardBreak'

const COMMANDS = {
  blockquote: 'toggleBlockquote',
  codeBlock: 'toggleCodeBlock',
  bulletList: 'toggleBulletList',
  orderedList: 'toggleOrderedList',
  horizontalRule: 'setHorizontalRule',
  hardBreak: 'setHardBreak',
} as const satisfies Record<NodeName, string>

const SHORTCUTS: Partial<Record<NodeName, string>> = {
  blockquote: 'Mod-Shift-b',
  codeBlock: 'Mod-Alt-c',
  bulletList: 'Mod-Shift-8',
  orderedList: 'Mod-Shift-7',
  hardBreak: 'Shift-Enter',
}

const LABELS: Record<NodeName, string> = {
  blockquote: 'Blockquote',
  codeBlock: 'Code block',
  bulletList: 'Bullet list',
  orderedList: 'Ordered list',
  horizontalRule: 'Horizontal rule',
  hardBreak: 'Hard break',
}

/** Toggle nodes wrap the selection and can be switched off again; the others are inserted. */
export const isToggleNode = (type: NodeName) => COMMANDS[type].startsWith('toggle')

/** Toggles a toggle node, inserts the others (which are never active). */
export const nodeAction = (type: NodeName) =>
  defineAction({
    label: LABELS[type],
    shortcut: SHORTCUTS[type],
    isAvailable: (editor) => !!editor.schema.nodes[type],
    can: (editor) => editor.can()[COMMANDS[type]](),
    isActive: (editor) => isToggleNode(type) && editor.isActive(type),
    run: (editor) => editor.chain().focus()[COMMANDS[type]]().run(),
  })
