<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, AlignVerticalJustifyStart, Ban, PaintBucket } from '@lucide/vue'
import { PopoverContent, PopoverRoot, PopoverTrigger } from 'reka-ui'
import { computed } from 'vue'
import { useEditorAction } from '../composables/useEditorAction'
import { DEFAULT_COLORS, type ColorOption } from '../core/colors'
import { cellBackgroundColorAction, cellVerticalAlignAction } from '../core/table'
import { useTtvComponents } from './registry'

const props = defineProps<{ editor?: Editor; colors?: ColorOption[]; label?: string }>()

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
