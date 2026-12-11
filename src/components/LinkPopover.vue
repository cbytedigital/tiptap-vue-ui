<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { Link } from '@lucide/vue'
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger, ToolbarButton } from 'reka-ui'
import { computed, ref } from 'vue'
import { useLink } from '../composables/useLink'
import { useColorScheme } from '../context'
import LinkForm from './LinkForm.vue'
import { useTtvComponents } from './registry'

const props = defineProps<{ placeholder?: string; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>()

const components = useTtvComponents()
const colorScheme = useColorScheme()
const { editor, isVisible, canSet, activeLink, label, setLink } = useLink({
  editor: () => props.editor,
  hideWhenUnavailable: props.hideWhenUnavailable,
})
const triggerLabel = computed(() => props.label ?? label.value)
const open = ref(false)

const apply = (value: string | null) => {
  setLink(value)
  open.value = false
}
</script>

<template>
  <PopoverRoot v-if="isVisible" v-model:open="open">
    <ToolbarButton as-child :disabled="!canSet">
      <PopoverTrigger as-child>
        <component
          :is="components.Button"
          :active="!!activeLink"
          :disabled="!canSet"
          :data-active-state="activeLink ? 'on' : 'off'"
          :aria-label="triggerLabel"
          :title="triggerLabel"
        >
          <Link class="ttv-icon" aria-hidden="true" />
        </component>
      </PopoverTrigger>
    </ToolbarButton>
    <PopoverPortal>
      <PopoverContent
        class="ttv-portal ttv-menu ttv-link-popover"
        :data-color-scheme="colorScheme"
        align="start"
        :side-offset="4"
        @close-auto-focus.prevent="editor?.commands.focus()"
      >
        <LinkForm :href="activeLink" :placeholder="placeholder" @apply="apply" />
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
