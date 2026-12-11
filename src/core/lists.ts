import { findParentNode, type CommandProps, type Editor } from '@tiptap/core'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import type { Selection } from '@tiptap/pm/state'
import { defineAction } from './action'

export type ListName = 'bulletList' | 'orderedList'

export interface ListStyleOption {
  value: string
  label: string
  marker: string
}

const LISTS = {
  bulletList: { attribute: 'listStyleType', label: 'Bullet list style', toggle: 'toggleBulletList' },
  orderedList: { attribute: 'type', label: 'Ordered list style', toggle: 'toggleOrderedList' },
} as const satisfies Record<ListName, { attribute: string; label: string; toggle: string }>

export const LIST_STYLES: Record<ListName, ListStyleOption[]> = {
  bulletList: [
    { value: 'disc', label: 'Disc', marker: '•' },
    { value: 'circle', label: 'Circle', marker: '◦' },
    { value: 'square', label: 'Square', marker: '▪' },
  ],
  orderedList: [
    { value: '1', label: 'Numbers', marker: '1.' },
    { value: 'a', label: 'Lowercase letters', marker: 'a.' },
    { value: 'A', label: 'Uppercase letters', marker: 'A.' },
    { value: 'i', label: 'Lowercase Roman numerals', marker: 'i.' },
    { value: 'I', label: 'Uppercase Roman numerals', marker: 'I.' },
  ],
}

// The stylesheet's defaults per nesting level of the same kind; deeper levels keep the last.
const LEVEL_STYLES: Record<ListName, string[]> = { bulletList: ['disc', 'circle', 'square'], orderedList: ['1', 'a', 'i'] }

// How many lists of this kind, down to the one at `depth`, sit around the selection.
const nestingLevel = (list: ListName, { $from }: Selection, depth: number) =>
  Array.from({ length: depth }, (_, index) => $from.node(index + 1)).filter((node) => node.type.name === list).length

const isList = (node: ProseMirrorNode) => !!node.type.spec.group?.split(' ').includes('list')

export const listStyleAction = (list: ListName) => {
  const { attribute, label, toggle } = LISTS[list]
  // The closest list of this kind may sit around another kind of list; the style menu only edits it in place when it is the closest list of all.
  const findClosest = (selection: Selection) => findParentNode((node) => node.type.name === list)(selection)
  const isClosestList = (editor: Editor) => findParentNode(isList)(editor.state.selection)?.node.type.name === list
  const setStyle =
    (value: string | null) =>
    ({ tr }: CommandProps) => {
      const target = findClosest(tr.selection)

      return !!target && !!tr.setNodeAttribute(target.pos, attribute, value)
    }

  return defineAction<string | null>({
    label,
    isAvailable: (editor) => attribute in (editor.schema.nodes[list]?.spec.attrs ?? {}),
    can: (editor) => isClosestList(editor) || editor.can()[toggle](),
    // Only for the closest list of all, which a style edits in place; one without its own style shows its level's default.
    getValue: (editor) => {
      const target = findClosest(editor.state.selection)

      if (!target || !isClosestList(editor)) {
        return undefined
      }

      const defaults = LEVEL_STYLES[list]

      return target.node.attrs[attribute] ?? defaults[Math.min(nestingLevel(list, editor.state.selection, target.depth), defaults.length) - 1]
    },
    run: (editor, value) => {
      const chain = editor.chain().focus()

      return (isClosestList(editor) ? chain : chain[toggle]()).command(setStyle(value)).run()
    },
  })
}
