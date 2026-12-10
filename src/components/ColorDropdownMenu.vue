<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { Ban, Baseline, ChevronDown, Highlighter, Pipette } from '@lucide/vue'
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger, ToolbarButton } from 'reka-ui'
import { computed, ref } from 'vue'
import { useColor } from '../composables/useColor'
import { useColorScheme } from '../context'
import { DEFAULT_COLORS, type ColorOption, type ColorType } from '../core/colors'
import { useTtvComponents } from './registry'

const props = withDefaults(
  defineProps<{ type: ColorType; colors?: ColorOption[]; custom?: boolean; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>(),
  { custom: true },
)

const components = useTtvComponents()
const colorScheme = useColorScheme()
const { isVisible, canSet, activeColor, label, setColor } = useColor({
  type: () => props.type,
  editor: () => props.editor,
  hideWhenUnavailable: props.hideWhenUnavailable,
})
const options = computed(() => props.colors ?? DEFAULT_COLORS[props.type])
const triggerLabel = computed(() => props.label ?? label.value)
const isCustomActive = computed(() => !!activeColor.value && !options.value.some((option) => option.value === activeColor.value))
const pickerValue = computed(() => (/^#[\da-f]{6}$/i.test(activeColor.value ?? '') ? activeColor.value : '#000000'))
const picker = ref<HTMLInputElement>()

const openPicker = () => (picker.value?.showPicker ? picker.value.showPicker() : picker.value?.click())
</script>

<template>
  <DropdownMenuRoot v-if="isVisible" :modal="false">
    <ToolbarButton as-child :disabled="!canSet">
      <DropdownMenuTrigger as-child>
        <component
          :is="components.Button"
          :active="!!activeColor"
          :disabled="!canSet"
          :data-active-state="activeColor ? 'on' : 'off'"
          :aria-label="triggerLabel"
          :title="triggerLabel"
        >
          <span class="ttv-color-indicator" :style="{ '--ttv-active-color': activeColor }">
            <component :is="type === 'color' ? Baseline : Highlighter" class="ttv-icon" aria-hidden="true" />
          </span>
          <ChevronDown class="ttv-icon ttv-icon--sm" aria-hidden="true" />
        </component>
      </DropdownMenuTrigger>
    </ToolbarButton>
    <input
      v-if="custom"
      ref="picker"
      type="color"
      class="ttv-color-input"
      tabindex="-1"
      aria-hidden="true"
      :value="pickerValue"
      @change="setColor(($event.target as HTMLInputElement).value)"
    />
    <DropdownMenuPortal>
      <DropdownMenuContent
        class="ttv-portal ttv-menu ttv-color-menu"
        :data-color-scheme="colorScheme"
        align="start"
        :side-offset="4"
        @close-auto-focus.prevent
      >
        <DropdownMenuItem
          v-for="option in options"
          :key="option.value"
          class="ttv-menu-item ttv-color-swatch"
          :data-active-state="option.value === activeColor ? 'on' : 'off'"
          :aria-label="option.label"
          :title="option.label"
          :style="{ '--ttv-swatch-color': option.value }"
          @select="setColor(option.value)"
        />
        <DropdownMenuItem
          v-if="custom"
          class="ttv-menu-item ttv-color-wide"
          :data-active-state="isCustomActive ? 'on' : 'off'"
          @select="openPicker"
        >
          <Pipette class="ttv-icon" aria-hidden="true" />
          <span>Custom color…</span>
          <span v-if="isCustomActive" class="ttv-color-preview" :style="{ '--ttv-swatch-color': activeColor }" />
        </DropdownMenuItem>
        <DropdownMenuItem class="ttv-menu-item ttv-color-wide" :disabled="!activeColor" @select="setColor(null)">
          <Ban class="ttv-icon" aria-hidden="true" />
          <span>Remove color</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
