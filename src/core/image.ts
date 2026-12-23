import { findParentNode, isNodeSelection, type Editor } from '@tiptap/core'
import type {} from '@tiptap/extension-image'
import { defineAction } from './action'

export type ImageUpload = (file: File) => Promise<string>

export type ImageErrorHandler = (error: unknown, file: File) => void

export interface ImageSource {
  src: string
  alt?: string
}

export const imageAction = defineAction<ImageSource>({
  label: 'Insert image',
  isAvailable: (editor) => !!editor.schema.nodes.image,
  can: (editor) => editor.can().setImage({ src: '' }),
  // In a code block the image goes below it, instead of splitting the code in two.
  run: (editor, { src, alt }) => {
    const code = findParentNode(({ type }) => !!type.spec.code)(editor.state.selection)
    const chain = editor.chain().focus()

    return (code ? chain.insertContentAt(code.pos + code.node.nodeSize, { type: 'image', attrs: { src, alt } }) : chain.setImage({ src, alt })).run()
  },
})

export const isImage = ({ type }: File) => type.startsWith('image/')

export const assertImage = (file: File) => {
  if (!isImage(file)) {
    throw new TypeError(`${file.name} is not an image`)
  }
}

export const getSelectedImage = ({ state: { selection } }: Editor) =>
  isNodeSelection(selection) && selection.node.type.name === 'image' ? selection : undefined

export const imageAltAction = defineAction<string>({
  label: 'Alt text',
  isAvailable: imageAction.isAvailable,
  can: (editor) => !!getSelectedImage(editor),
  getValue: (editor) => {
    const image = getSelectedImage(editor)

    return image && (image.node.attrs.alt ?? '')
  },
  // An attribute step, unlike `updateAttributes`, keeps the image selected.
  run: (editor, value) =>
    editor
      .chain()
      .focus()
      .command(({ tr }) => !!tr.setNodeAttribute(tr.selection.from, 'alt', value.trim()))
      .run(),
})

export const removeImageAction = defineAction({
  label: 'Remove image',
  isAvailable: imageAction.isAvailable,
  can: (editor) => !!getSelectedImage(editor),
  isActive: () => false,
  run: (editor) => editor.chain().focus().deleteSelection().run(),
})

export const shouldShowImageBubble = (editor: Editor) => editor.isEditable && editor.view.hasFocus() && !!getSelectedImage(editor)

export const readFileAsDataUrl: ImageUpload = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
