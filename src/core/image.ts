import type { Editor } from '@tiptap/core'
import type {} from '@tiptap/extension-image'

export type ImageUpload = (file: File) => Promise<string>

export const isImageInSchema = (editor: Editor) => !!editor.schema.nodes.image

export const canInsertImage = (editor: Editor) =>
  editor.isEditable && isImageInSchema(editor) && editor.can().setImage({ src: '' })

export const insertImage = (editor: Editor, src: string, alt?: string) =>
  canInsertImage(editor) && editor.chain().focus().setImage({ src, alt }).run()

/** Default upload: inlines the file as a data URL (configure `Image` with `allowBase64: true` to keep it on reload). */
export const readFileAsDataUrl: ImageUpload = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
