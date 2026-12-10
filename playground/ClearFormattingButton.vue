<script setup lang="ts">
import { RemoveFormatting } from '@lucide/vue'
import { computed } from 'vue'
import { TtvToolbarButton, useTiptapEditor } from 'tiptap-vue-ui'

const editor = useTiptapEditor()
const canClear = computed(() => !!editor.value?.can().unsetAllMarks())
</script>

<template>
  <TtvToolbarButton
    :disabled="!canClear"
    aria-label="Clear formatting"
    title="Clear formatting"
    @click="editor?.chain().focus().unsetAllMarks().clearNodes().run()"
  >
    <RemoveFormatting class="ttv-icon" aria-hidden="true" />
  </TtvToolbarButton>
</template>
