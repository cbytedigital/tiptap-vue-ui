<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { ImagePlus } from '@lucide/vue'
import { ref } from 'vue'
import { useImageUpload } from '../composables/useImageUpload'
import { useProvidedImageError, useProvidedImageUpload } from '../context'
import { readFileAsDataUrl, type ImageUpload } from '../core/image'
import TtvToolbarButton from './TtvToolbarButton.vue'

const props = withDefaults(
  defineProps<{ upload?: ImageUpload; accept?: string; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>(),
  { accept: 'image/*' },
)

const emit = defineEmits<{ error: [error: unknown] }>()

const fileInput = ref<HTMLInputElement>()
const providedUpload = useProvidedImageUpload()
const onProvidedError = useProvidedImageError()

const { isVisible, canInsert, label, uploadImage } = useImageUpload({
  editor: () => props.editor,
  upload: (file) => (props.upload ?? providedUpload?.value ?? readFileAsDataUrl)(file),
  hideWhenUnavailable: () => props.hideWhenUnavailable,
})

const onChange = async () => {
  const input = fileInput.value!
  const file = input.files?.[0]

  if (!file) {
    return
  }

  try {
    await uploadImage(file)
  } catch (error) {
    emit('error', error)
    onProvidedError?.(error, file)
  } finally {
    input.value = ''
  }
}
</script>

<template>
  <template v-if="isVisible">
    <TtvToolbarButton
      :disabled="!canInsert"
      :aria-label="props.label ?? label"
      :title="props.label ?? label"
      @click="fileInput?.click()"
    >
      <slot>
        <ImagePlus class="ttv-icon" aria-hidden="true" />
      </slot>
    </TtvToolbarButton>
    <input ref="fileInput" type="file" :accept="accept" hidden @change="onChange" />
  </template>
</template>
