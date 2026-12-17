<script setup lang="ts">
import { RemoveFormatting } from '@lucide/vue'
import { defineAction, TtvToolbarButton, useEditorAction } from '@cbytedigital/tiptap-vue-ui'

const clearFormatting = defineAction({
  label: 'Clear formatting',
  isAvailable: () => true,
  can: (editor) => editor.can().unsetAllMarks(),
  run: (editor) => editor.chain().focus().unsetAllMarks().clearNodes().run(),
})

const { canRun, label, run } = useEditorAction(clearFormatting)
</script>

<template>
  <TtvToolbarButton :disabled="!canRun" :aria-label="label" :title="label" @click="run()">
    <RemoveFormatting class="ttv-icon" aria-hidden="true" />
  </TtvToolbarButton>
</template>
