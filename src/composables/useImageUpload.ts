import { computed, ref } from 'vue'
import { assertImage, imageAction, readFileAsDataUrl, type ImageUpload } from '../core/image'
import { useImageUploadCount } from '../context'
import { useEditorAction, type UseEditorActionOptions } from './useEditorAction'

export interface UseImageUploadOptions extends UseEditorActionOptions {
  upload?: ImageUpload
}

export const useImageUpload = ({ upload = readFileAsDataUrl, ...options }: UseImageUploadOptions = {}) => {
  const { canRun, run, ...action } = useEditorAction(imageAction, options)
  const isUploading = ref(false)
  const uploadCount = useImageUploadCount()
  const canInsert = computed(() => canRun.value && !isUploading.value)

  const uploadImage = async (file: File) => {
    if (!canInsert.value) {
      return false
    }

    // accept="image/*" is only a hint: the file dialog can still pick any file.
    assertImage(file)

    isUploading.value = true
    uploadCount.value++

    try {
      return run({ src: await upload(file), alt: file.name })
    } finally {
      isUploading.value = false
      uploadCount.value--
    }
  }

  return { ...action, canInsert, isUploading, uploadImage }
}
