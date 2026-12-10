import type { Editor } from '@tiptap/core'
import { computed, ref, type MaybeRefOrGetter } from 'vue'
import { useTiptapEditor } from '../context'
import { canInsertImage, insertImage, isImageInSchema, readFileAsDataUrl, type ImageUpload } from '../core/image'

export interface UseImageUploadOptions {
  editor?: MaybeRefOrGetter<Editor | undefined>
  upload?: ImageUpload
  hideWhenUnavailable?: boolean
}

export const useImageUpload = ({ editor, upload = readFileAsDataUrl, hideWhenUnavailable = false }: UseImageUploadOptions = {}) => {
  const current = useTiptapEditor(editor)
  const isUploading = ref(false)
  const canInsert = computed(() => !!current.value && !isUploading.value && canInsertImage(current.value))

  const uploadImage = async (file: File) => {
    if (!canInsert.value) {
      return false
    }

    isUploading.value = true

    try {
      const src = await upload(file)

      return !!current.value && insertImage(current.value, src, file.name)
    } finally {
      isUploading.value = false
    }
  }

  return {
    editor: current,
    canInsert,
    isUploading,
    isVisible: computed(() => !!current.value && isImageInSchema(current.value) && (!hideWhenUnavailable || canInsert.value)),
    label: computed(() => 'Insert image'),
    uploadImage,
  }
}
