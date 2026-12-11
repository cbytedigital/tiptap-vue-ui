import type {} from '@tiptap/extension-image'
import { defineAction } from './action'

export type ImageUpload = (file: File) => Promise<string>

export interface ImageSource {
  src: string
  alt?: string
}

/** Inserts an image at the selection. */
export const imageAction = defineAction<ImageSource>({
  label: 'Insert image',
  isAvailable: (editor) => !!editor.schema.nodes.image,
  can: (editor) => editor.can().setImage({ src: '' }),
  run: (editor, { src, alt }) => editor.chain().focus().setImage({ src, alt }).run(),
})

/** Default upload: inlines the file as a data URL (configure `Image` with `allowBase64: true` to keep it on reload). */
export const readFileAsDataUrl: ImageUpload = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
