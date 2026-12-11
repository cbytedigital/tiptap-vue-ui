import { computed, ref } from 'vue'
import { imageAction, readFileAsDataUrl, type ImageUpload } from '../core/image'
import { useEditorAction, type UseEditorActionOptions } from './useEditorAction'

export interface UseImageUploadOptions extends UseEditorActionOptions {
  upload?: ImageUpload
}

export const useImageUpload = ({ upload = readFileAsDataUrl, ...options }: UseImageUploadOptions = {}) => {
  const { canRun, run, ...action } = useEditorAction(imageAction, options)
  const isUploading = ref(false)
  const canInsert = computed(() => canRun.value && !isUploading.value)

  const uploadImage = async (file: File) => {
    if (!canInsert.value) {
      return false
    }

    // accept="image/*" is only a hint: the file dialog can still pick any file.
    if (!file.type.startsWith('image/')) {
      throw new TypeError(`${file.name} is not an image`)
    }

    isUploading.value = true

    try {
      return run({ src: await upload(file), alt: file.name })
    } finally {
      isUploading.value = false
    }
  }

  return { ...action, canInsert, isUploading, uploadImage }
}
