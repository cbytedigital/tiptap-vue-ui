import { Extension } from '@tiptap/core'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import { Plugin } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { textStyleAction, type TextStyleOption } from './textStyle'

export type ColorType = 'color' | 'backgroundColor'

export type ColorOption = TextStyleOption

const LABELS: Record<ColorType, string> = { color: 'Text color', backgroundColor: 'Background color' }

const palette = (values: string[]): ColorOption[] =>
  ['Gray', 'Brown', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Pink', 'Red'].map((label, i) => ({ label, value: values[i]! }))

export const DEFAULT_COLORS: Record<ColorType, ColorOption[]> = {
  color: palette(['#6b7280', '#92400e', '#ea580c', '#ca8a04', '#16a34a', '#2563eb', '#9333ea', '#db2777', '#dc2626']),
  backgroundColor: palette(['#f3f4f6', '#f5e6d3', '#ffedd5', '#fef9c3', '#dcfce7', '#dbeafe', '#f3e8ff', '#fce7f3', '#fee2e2']),
}

export const colorAction = (type: ColorType) => textStyleAction(type, LABELS[type])

const textColorDecorations = (doc: ProseMirrorNode) => {
  const decorations: Decoration[] = []

  doc.descendants((node, pos) => {
    const attrs = node.isText ? node.marks.find(({ type }) => type.name === 'textStyle')?.attrs : undefined

    if (attrs?.color && !attrs.backgroundColor) {
      decorations.push(Decoration.inline(pos, pos + node.nodeSize, { class: 'ttv-text-color', style: `--ttv-text-color: ${attrs.color}` }))
    }
  })

  return DecorationSet.create(doc, decorations)
}

/**
 * Text colors are stored as light-scheme values. This hands each one to the stylesheet in `--ttv-text-color`, only in
 * the editor and not in its HTML, so the dark scheme can lighten it to stay readable.
 */
export const TextColorDecorations = Extension.create({
  name: 'ttvTextColorDecorations',
  addProseMirrorPlugins: () => [
    new Plugin<DecorationSet>({
      state: {
        init: (_, { doc }) => textColorDecorations(doc),
        apply: (tr, decorations) => (tr.docChanged ? textColorDecorations(tr.doc) : decorations),
      },
      props: {
        decorations(state) {
          return this.getState(state)
        },
      },
    }),
  ],
})
