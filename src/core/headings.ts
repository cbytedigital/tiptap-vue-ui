import { defineAction } from './action'

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export const headingAction = (level: HeadingLevel) =>
  defineAction({
    label: `Heading ${level}`,
    shortcut: `Mod-Alt-${level}`,
    isAvailable: (editor) => !!editor.schema.nodes.heading,
    can: (editor) => editor.can().toggleHeading({ level }),
    isActive: (editor) => editor.isActive('heading', { level }),
    run: (editor) => editor.chain().focus().toggleHeading({ level }).run(),
  })

export const paragraphAction = defineAction({
  label: 'Paragraph',
  shortcut: 'Mod-Alt-0',
  isAvailable: (editor) => !!editor.schema.nodes.paragraph,
  can: (editor) => editor.can().setParagraph(),
  isActive: (editor) => editor.isActive('paragraph'),
  run: (editor) => editor.chain().focus().setParagraph().run(),
})
