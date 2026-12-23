import { getRenderedAttributes, mergeAttributes } from '@tiptap/core'
import Image from '@tiptap/extension-image'

const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right']
const MIN_WIDTH = 24

const getContentWidth = (element: HTMLElement) => {
  const { paddingLeft, paddingRight } = getComputedStyle(element)

  return element.clientWidth - (parseFloat(paddingLeft) || 0) - (parseFloat(paddingRight) || 0)
}

/** Own node view: Tiptap's `resize` option ignores undo, the end of a touch, read-only at the start and widths such as `100%`. */
export const ResizableImage = Image.extend({
  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = Object.assign(document.createElement('span'), { className: 'ttv-image' })
      // Not draggable itself, so the browser drags the wrapper: the whole node.
      const img = Object.assign(document.createElement('img'), { draggable: false })
      let drag: AbortController | undefined

      const render = () => {
        const extensionAttributes = editor.extensionManager.attributes.filter(({ type }) => type === node.type.name)
        const attributes: Record<string, unknown> = {
          draggable: false,
          ...mergeAttributes(this.options.HTMLAttributes, getRenderedAttributes(node, extensionAttributes)),
        }
        const { width } = attributes

        // A percentage is relative to the text around the image, so it goes on the wrapper, which the image then fills.
        const isPercentage = typeof width === 'string' && /^[\d.]+%$/.test(width)
        dom.style.width = isPercentage ? width : ''
        if (isPercentage) attributes.width = '100%'

        img.getAttributeNames().forEach((name) => attributes[name] == null && img.removeAttribute(name))
        Object.entries(attributes).forEach(([name, value]) => {
          // Only on a change: setting the same `src` loads the image again.
          if (value != null && img.getAttribute(name) !== String(value)) img.setAttribute(name, String(value))
        })
      }

      const stop = () => {
        drag?.abort()
        drag = undefined
        render()
      }

      const start = (event: PointerEvent) => {
        const { width: startWidth, height: startHeight } = img.getBoundingClientRect()

        if (event.button || !event.isPrimary || !editor.isEditable || !startWidth || !startHeight) {
          return
        }

        stop()
        drag = new AbortController()

        const { signal } = drag
        const handle = event.currentTarget as HTMLElement
        const direction = handle.dataset.corner!.endsWith('left') ? -1 : 1
        const min = Math.min(MIN_WIDTH, startWidth)
        const max = getContentWidth(dom.parentElement!)
        const initial = Math.round(startWidth)
        let width = initial

        handle.setPointerCapture(event.pointerId)

        handle.addEventListener(
          'pointermove',
          ({ clientX }) => {
            width = Math.round(Math.min(max, Math.max(min, startWidth + direction * (clientX - event.clientX))))
            dom.style.width = ''
            img.style.width = `${width}px`
          },
          { signal },
        )

        handle.addEventListener(
          'pointerup',
          () => {
            const pos = getPos()
            stop()

            if (width !== initial && pos !== undefined && editor.isEditable) {
              // Attribute steps, unlike `updateAttributes`, keep the image selected.
              editor.commands.command(({ tr }) => {
                tr.setNodeAttribute(pos, 'width', width).setNodeAttribute(pos, 'height', Math.round((width * startHeight) / startWidth))

                return true
              })
            }
          },
          { signal },
        )

        handle.addEventListener('pointercancel', stop, { signal })

        // Capture, so Escape doesn't also close a dialog around the editor.
        window.addEventListener(
          'keydown',
          (event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              event.stopPropagation()
              stop()
            }
          },
          { signal, capture: true },
        )
      }

      const handles = CORNERS.map((corner) => {
        const handle = Object.assign(document.createElement('span'), { className: 'ttv-image-handle' })
        handle.dataset.corner = corner
        handle.addEventListener('pointerdown', start)
        // Keeps the selection and the focus, and keeps the browser from dragging the image.
        handle.addEventListener('mousedown', (event) => event.preventDefault())

        return handle
      })

      // A long press on a handle can still start dragging the image on touch screens.
      dom.addEventListener('dragstart', (event) => drag && event.preventDefault())
      dom.append(img, ...handles)
      render()

      return {
        dom,
        update: (updated) => {
          if (updated.type !== node.type) {
            return false
          }

          if (updated !== node) {
            node = updated
            stop()
          }

          return true
        },
        destroy: () => drag?.abort(),
      }
    }
  },
})
