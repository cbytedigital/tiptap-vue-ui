<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { ChevronDown } from '@lucide/vue'
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger, ToolbarButton } from 'reka-ui'
import { computed } from 'vue'
import { useEditorAction } from '../composables/useEditorAction'
import { useColorScheme } from '../context'
import { fontFamilyAction } from '../core/fontFamily'
import { fontSizeAction } from '../core/fontSize'
import type { TextStyleOption } from '../core/textStyle'
import { useTtvComponents } from './registry'

const props = defineProps<{
  type: 'fontFamily' | 'fontSize'
  options: TextStyleOption[]
  defaultLabel: string
  editor?: Editor
  label?: string
  hideWhenUnavailable?: boolean
}>()

const isFont = computed(() => props.type === 'fontFamily')
const components = useTtvComponents()
const colorScheme = useColorScheme()
const {
  isVisible,
  canRun,
  value: active,
  label,
  run: setValue,
} = useEditorAction(() => (isFont.value ? fontFamilyAction : fontSizeAction), {
  editor: () => props.editor,
  hideWhenUnavailable: () => props.hideWhenUnavailable,
})
// An unknown font family shows its first family rather than the whole fallback stack.
const activeLabel = computed(
  () =>
    props.options.find((option) => option.value === active.value)?.label ??
    (isFont.value ? active.value?.split(',')[0] : active.value) ??
    props.defaultLabel,
)
const triggerLabel = computed(() => `${props.label ?? label.value}: ${activeLabel.value}`)
</script>

<template>
  <DropdownMenuRoot v-if="isVisible" :modal="false">
    <ToolbarButton as-child :disabled="!canRun">
      <DropdownMenuTrigger as-child>
        <component
          :is="components.Button"
          :active="!!active"
          :disabled="!canRun"
          :data-active-state="active ? 'on' : 'off'"
          :aria-label="triggerLabel"
          :title="triggerLabel"
        >
          <span class="ttv-font-label">{{ activeLabel }}</span>
          <ChevronDown class="ttv-icon ttv-icon--sm" aria-hidden="true" />
        </component>
      </DropdownMenuTrigger>
    </ToolbarButton>
    <DropdownMenuPortal>
      <DropdownMenuContent
        class="ttv-portal ttv-menu"
        :data-color-scheme="colorScheme"
        align="start"
        :side-offset="4"
        @close-auto-focus.prevent
      >
        <DropdownMenuItem class="ttv-menu-item" :data-active-state="active ? 'off' : 'on'" @select="setValue(null)">
          {{ defaultLabel }}
        </DropdownMenuItem>
        <DropdownMenuItem
          v-for="option in options"
          :key="option.value"
          class="ttv-menu-item"
          :style="isFont ? { fontFamily: option.value } : undefined"
          :data-active-state="option.value === active ? 'on' : 'off'"
          @select="setValue(option.value)"
        >
          {{ option.label }}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
