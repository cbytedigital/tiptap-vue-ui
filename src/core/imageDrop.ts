import { Extension, type Editor } from '@tiptap/core'
import { closeHistory } from '@tiptap/pm/history'
import { Fragment, Slice, type Node, type NodeType } from '@tiptap/pm/model'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'
import { dropPoint } from '@tiptap/pm/transform'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { assertImage, isImage, readFileAsDataUrl, type ImageErrorHandler, type ImageUpload } from './image'

export interface ImageDropOptions {
  upload: ImageUpload
  onError: ImageErrorHandler
}

interface PendingImage {
  file: File
  pos: number
}

type ImageDropMeta = { add: PendingImage[] } | { finish: File }

/** Transaction meta for replacing the whole document: images still uploading belonged to the old one. */
export const DISCARD_PENDING_IMAGES = 'ttvDiscardPendingImages'

const key = new PluginKey<PendingImage[]>('ttvImageDrop')

export const hasPendingImages = (state: EditorState) => !!key.getState(state)?.length

/** Where an image can go near `pos`. In a code block that is below it, instead of splitting the code in two. */
const findImagePosition = (doc: Node, pos: number, type: NodeType) => {
  const $pos = doc.resolve(pos)

  for (let depth = $pos.depth; depth > 0; depth--) {
    if ($pos.node(depth).type.spec.code) return $pos.after(depth)
  }

  return dropPoint(doc, pos, new Slice(Fragment.from(type.create()), 0, 0)) ?? doc.content.size
}

const createPlaceholder = (name: string) => () =>
  Object.assign(document.createElement('div'), { className: 'ttv-image-placeholder', role: 'status', textContent: `Uploading ${name}…` })

/** Uploads images that are dropped or pasted, with a placeholder at their position until the upload is done. */
export const ImageDrop = Extension.create<ImageDropOptions>({
  name: 'ttvImageDrop',

  addOptions: () => ({ upload: readFileAsDataUrl, onError: () => {} }),

  addProseMirrorPlugins() {
    const { editor, options } = this

    return [
      new Plugin<PendingImage[]>({
        key,
        state: {
          init: () => [],
          apply: (tr, pending) => {
            if (tr.getMeta(DISCARD_PENDING_IMAGES)) return []

            const meta: ImageDropMeta | undefined = tr.getMeta(key)
            const finished = meta && 'finish' in meta ? pending.findIndex(({ file }) => file === meta.finish) : -1
            const mapped = pending.flatMap(({ file, pos }, index) => {
              // Images at the same position keep their order: those before the finished one stay in front of it.
              const { pos: newPos, deletedAcross } = tr.mapping.mapResult(pos, index < finished ? -1 : 1)

              return index === finished || deletedAcross ? [] : [{ file, pos: newPos }]
            })

            return meta && 'add' in meta ? [...mapped, ...meta.add] : mapped
          },
        },
        props: {
          decorations: (state) =>
            DecorationSet.create(
              state.doc,
              key.getState(state)!.map(({ file, pos }) => Decoration.widget(pos, createPlaceholder(file.name))),
            ),
          handleDOMEvents: {
            // Also in a read-only editor, where the browser would otherwise open the dropped file.
            dragover: (view, event) => {
              if (view.editable || !event.dataTransfer?.types.includes('Files')) return false

              event.preventDefault()
              event.dataTransfer.dropEffect = 'none'
              return true
            },
            drop: (view, event) => {
              const files = [...(event.dataTransfer?.files ?? [])]
              // The browser can add a file to an image that is dragged within the editor.
              if (!files.length || view.dragging) return false

              event.preventDefault()
              if (view.editable) {
                const target = view.posAtCoords({ left: event.clientX, top: event.clientY })
                insertImages(editor, files, target?.pos ?? view.state.doc.content.size, options)
              }
              return true
            },
          },
          handlePaste: (view, { clipboardData }) => {
            const images = [...(clipboardData?.files ?? [])].filter(isImage)
            // Word and Excel add a picture of the copied text to its HTML.
            if (!images.length || clipboardData!.types.includes('text/html')) return false

            if (!view.state.selection.empty) view.dispatch(view.state.tr.deleteSelection())
            insertImages(editor, images, view.state.selection.from, options)
            return true
          },
        },
      }),
    ]
  },
})

const insertImages = (editor: Editor, files: File[], pos: number, { upload, onError }: ImageDropOptions) => {
  const { view } = editor
  const type = view.state.schema.nodes.image
  if (!type) return

  const images = files.filter((file) => {
    try {
      assertImage(file)
      return true
    } catch (error) {
      onError(error, file)
      return false
    }
  })
  if (!images.length) return

  const target = findImagePosition(view.state.doc, pos, type)
  view.dispatch(view.state.tr.setMeta(key, { add: images.map((file) => ({ file, pos: target })) }))

  const finish = (file: File, src?: string) => {
    if (editor.isDestroyed) return

    const { state } = view
    const pending = key.getState(state)?.find((image) => image.file === file)
    if (!pending) return

    const tr = state.tr.setMeta(key, { finish: file })
    if (src !== undefined && view.editable) {
      closeHistory(tr).insert(findImagePosition(state.doc, pending.pos, type), type.create({ src, alt: file.name }))
    }
    view.dispatch(tr)
  }

  images.forEach(async (file) => {
    try {
      finish(file, await upload(file))
    } catch (error) {
      finish(file)
      onError(error, file)
    }
  })
}
