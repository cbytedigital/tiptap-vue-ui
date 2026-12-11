<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { CornerDownLeft, ExternalLink, Link, Unlink } from '@lucide/vue'
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger, ToolbarButton } from 'reka-ui'
import { computed, ref, watch } from 'vue'
import { useLink } from '../composables/useLink'
import { useColorScheme } from '../context'
import { useTtvComponents } from './registry'

const props = withDefaults(defineProps<{ placeholder?: string; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>(), {
  placeholder: 'Paste a link…',
})

const components = useTtvComponents()
const colorScheme = useColorScheme()
const { editor, isVisible, canSet, activeLink, label, setLink } = useLink({
  editor: () => props.editor,
  hideWhenUnavailable: props.hideWhenUnavailable,
})
const triggerLabel = computed(() => props.label ?? label.value)
const open = ref(false)
const href = ref('')

watch(open, (isOpen) => isOpen && (href.value = activeLink.value ?? ''))

const apply = (value: string | null) => {
  setLink(value)
  open.value = false
}

const openLink = () => activeLink.value && window.open(activeLink.value, '_blank', 'noopener,noreferrer')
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
        <form class="ttv-link-form" @submit.prevent="apply(href)">
          <input v-model="href" class="ttv-link-input" type="text" inputmode="url" :placeholder="placeholder" aria-label="URL" />
          <component :is="components.Button" type="submit" :disabled="!href.trim()" aria-label="Apply link" title="Apply link">
            <CornerDownLeft class="ttv-icon" aria-hidden="true" />
          </component>
          <component :is="components.Button" :disabled="!activeLink" aria-label="Open link" title="Open link" @click="openLink">
            <ExternalLink class="ttv-icon" aria-hidden="true" />
          </component>
          <component :is="components.Button" :disabled="!activeLink" aria-label="Remove link" title="Remove link" @click="apply(null)">
            <Unlink class="ttv-icon" aria-hidden="true" />
          </component>
        </form>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
