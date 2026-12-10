<script setup lang="ts">
import { ImagePlus } from '@lucide/vue'
import { computed, ref } from 'vue'
import { TtvToolbarButton, useTiptapEditor } from 'tiptap-vue-ui'

const props = defineProps<{ upload: (file: File) => Promise<string> }>()

const editor = useTiptapEditor()
const fileInput = ref<HTMLInputElement>()
const isUploading = ref(false)
const canInsert = computed(() => !!editor.value?.isEditable && editor.value.can().setImage({ src: '' }))

const insertImage = async () => {
  const file = fileInput.value?.files?.[0]

  if (!file || !editor.value) {
    return
  }

  isUploading.value = true

  try {
    editor.value.chain().focus().setImage({ src: await props.upload(file), alt: file.name }).run()
  } finally {
    isUploading.value = false
    fileInput.value!.value = ''
  }
}
</script>

<template>
  <TtvToolbarButton
    :disabled="!canInsert || isUploading"
    aria-label="Insert image"
    title="Insert image"
    @click="fileInput?.click()"
  >
    <ImagePlus class="ttv-icon" aria-hidden="true" />
  </TtvToolbarButton>
  <input ref="fileInput" type="file" accept="image/*" hidden @change="insertImage" />
</template>
