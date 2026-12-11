<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { ChevronDown } from '@lucide/vue'
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger, ToolbarButton } from 'reka-ui'
import { computed } from 'vue'
import { useEditorAction } from '../composables/useEditorAction'
import { useColorScheme } from '../context'
import { DEFAULT_FONT_SIZES, fontSizeAction } from '../core/fontSize'
import type { TextStyleOption } from '../core/textStyle'
import { useTtvComponents } from './registry'

const props = withDefaults(
  defineProps<{ sizes?: TextStyleOption[]; defaultLabel?: string; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>(),
  { sizes: () => DEFAULT_FONT_SIZES, defaultLabel: 'Default' },
)

const components = useTtvComponents()
const colorScheme = useColorScheme()
const {
  isVisible,
  canRun,
  value: activeSize,
  label,
  run: setSize,
} = useEditorAction(fontSizeAction, { editor: () => props.editor, hideWhenUnavailable: () => props.hideWhenUnavailable })
const activeLabel = computed(() => props.sizes.find((size) => size.value === activeSize.value)?.label ?? activeSize.value ?? props.defaultLabel)
const triggerLabel = computed(() => `${props.label ?? label.value}: ${activeLabel.value}`)
</script>

<template>
  <DropdownMenuRoot v-if="isVisible" :modal="false">
    <ToolbarButton as-child :disabled="!canRun">
      <DropdownMenuTrigger as-child>
        <component
          :is="components.Button"
          :active="!!activeSize"
          :disabled="!canRun"
          :data-active-state="activeSize ? 'on' : 'off'"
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
        <DropdownMenuItem class="ttv-menu-item" :data-active-state="activeSize ? 'off' : 'on'" @select="setSize(null)">
          {{ defaultLabel }}
        </DropdownMenuItem>
        <DropdownMenuItem
          v-for="size in sizes"
          :key="size.value"
          class="ttv-menu-item"
          :data-active-state="size.value === activeSize ? 'on' : 'off'"
          @select="setSize(size.value)"
        >
          {{ size.label }}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
