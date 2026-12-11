<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { ChevronDown } from '@lucide/vue'
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger, ToolbarButton } from 'reka-ui'
import { computed } from 'vue'
import { useEditorAction } from '../composables/useEditorAction'
import { useColorScheme } from '../context'
import { DEFAULT_FONT_FAMILIES, fontFamilyAction, type FontFamilyOption } from '../core/fontFamily'
import { useTtvComponents } from './registry'

const props = withDefaults(
  defineProps<{ fonts?: FontFamilyOption[]; defaultLabel?: string; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>(),
  { fonts: () => DEFAULT_FONT_FAMILIES, defaultLabel: 'Default' },
)

const components = useTtvComponents()
const colorScheme = useColorScheme()
const {
  isVisible,
  canRun,
  value: activeFontFamily,
  label,
  run: setFontFamily,
} = useEditorAction(fontFamilyAction, { editor: () => props.editor, hideWhenUnavailable: () => props.hideWhenUnavailable })
const activeLabel = computed(
  () =>
    props.fonts.find((font) => font.value === activeFontFamily.value)?.label ??
    activeFontFamily.value?.split(',')[0] ??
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
          :active="!!activeFontFamily"
          :disabled="!canRun"
          :data-active-state="activeFontFamily ? 'on' : 'off'"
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
        <DropdownMenuItem
          class="ttv-menu-item"
          :data-active-state="activeFontFamily ? 'off' : 'on'"
          @select="setFontFamily(null)"
        >
          {{ defaultLabel }}
        </DropdownMenuItem>
        <DropdownMenuItem
          v-for="font in fonts"
          :key="font.value"
          class="ttv-menu-item"
          :style="{ fontFamily: font.value }"
          :data-active-state="font.value === activeFontFamily ? 'on' : 'off'"
          @select="setFontFamily(font.value)"
        >
          {{ font.label }}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
