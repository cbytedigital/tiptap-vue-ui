import { defineAction } from './action'

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

/** Toggles between a heading of this level and a paragraph. */
export const headingAction = (level: HeadingLevel) =>
  defineAction({
    label: `Heading ${level}`,
    shortcut: `Mod-Alt-${level}`,
    isAvailable: (editor) => !!editor.schema.nodes.heading,
    can: (editor) => editor.can().toggleHeading({ level }),
    isActive: (editor) => editor.isActive('heading', { level }),
    run: (editor) => editor.chain().focus().toggleHeading({ level }).run(),
  })
