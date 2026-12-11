<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, AlignVerticalJustifyStart, Ban, PaintBucket, Pipette } from '@lucide/vue'
import { PopoverContent, PopoverRoot, PopoverTrigger } from 'reka-ui'
import { computed, ref } from 'vue'
import { useEditorAction } from '../composables/useEditorAction'
import { DEFAULT_COLORS, type ColorOption } from '../core/colors'
import { cellBackgroundColorAction, cellVerticalAlignAction } from '../core/table'
import { useTtvComponents } from './registry'

const props = withDefaults(defineProps<{ editor?: Editor; colors?: ColorOption[]; custom?: boolean; label?: string }>(), { custom: true })

const ALIGNMENTS = [
  { action: cellVerticalAlignAction('top'), icon: AlignVerticalJustifyStart },
  { action: cellVerticalAlignAction('middle'), icon: AlignVerticalJustifyCenter },
  { action: cellVerticalAlignAction('bottom'), icon: AlignVerticalJustifyEnd },
]

const components = useTtvComponents()
const options = { editor: () => props.editor }
const { editor, isVisible: hasColor, canRun, value: color, run: setColor } = useEditorAction(cellBackgroundColorAction, options)
const { isVisible: hasAlign, canRun: canAlign } = useEditorAction(ALIGNMENTS[0]!.action, options)
const colorOptions = computed(() => props.colors ?? DEFAULT_COLORS.backgroundColor)
const triggerLabel = computed(() => props.label ?? 'Cell properties')
const isCustomActive = computed(() => !!color.value && !colorOptions.value.some((option) => option.value === color.value))
const pickerValue = computed(() => (/^#[\da-f]{6}$/i.test(color.value ?? '') ? color.value : '#000000'))
const picker = ref<HTMLInputElement>()

const openPicker = () => (picker.value?.showPicker ? picker.value.showPicker() : picker.value?.click())

const controlProps = (label: string, active: boolean) => ({
  active,
  'aria-pressed': active,
  'data-active-state': active ? 'on' : 'off',
  'aria-label': label,
  title: label,
})
</script>

<template>
  <PopoverRoot v-if="editor && (hasColor || hasAlign)">
    <PopoverTrigger as-child>
      <component :is="components.Button" :disabled="!canRun && !canAlign" :aria-label="triggerLabel" :title="triggerLabel">
        <PaintBucket class="ttv-icon" aria-hidden="true" />
      </component>
    </PopoverTrigger>
    <!-- Not portalled: inside the bubble menu, focus in the popover keeps that menu open. -->
    <PopoverContent class="ttv-menu ttv-cell-properties" align="center" :side-offset="8">
      <div v-if="hasColor" class="ttv-cell-colors" role="group" :aria-label="cellBackgroundColorAction.label">
        <component
          :is="components.Button"
          v-for="option in colorOptions"
          :key="option.value"
          v-bind="controlProps(option.label, option.value === color)"
          @click="setColor(option.value)"
        >
          <span class="ttv-color-preview" :style="{ '--ttv-swatch-color': option.value }" />
        </component>
        <component :is="components.Button" v-bind="controlProps('No color', !color)" @click="setColor(null)">
          <Ban class="ttv-icon" aria-hidden="true" />
        </component>
        <template v-if="custom">
          <component :is="components.Button" class="ttv-cell-custom" v-bind="controlProps('Custom color', isCustomActive)" @click="openPicker">
            <Pipette class="ttv-icon" aria-hidden="true" />
            <span>Custom color…</span>
            <span v-if="isCustomActive" class="ttv-color-preview" :style="{ '--ttv-swatch-color': color }" />
          </component>
          <input
            ref="picker"
            type="color"
            class="ttv-color-input"
            tabindex="-1"
            aria-hidden="true"
            :value="pickerValue"
            @change="setColor(($event.target as HTMLInputElement).value)"
          />
        </template>
      </div>
      <div v-if="hasAlign" class="ttv-cell-alignments" role="group" aria-label="Vertical alignment">
        <component
          :is="components.Button"
          v-for="{ action, icon } in ALIGNMENTS"
          :key="action.label"
          v-bind="controlProps(action.label, action.isActive(editor))"
          @click="action.run(editor)"
        >
          <component :is="icon" class="ttv-icon" aria-hidden="true" />
        </component>
      </div>
    </PopoverContent>
  </PopoverRoot>
</template>
