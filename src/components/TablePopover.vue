<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { ChevronDown, Table } from '@lucide/vue'
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger, ToolbarButton } from 'reka-ui'
import { computed, ref, useId } from 'vue'
import { useEditorAction } from '../composables/useEditorAction'
import { useColorScheme } from '../context'
import { insertTableAction, type TableSize } from '../core/table'
import { useTtvComponents } from './registry'

const props = defineProps<{ editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>()

const MAX = 8

const MOVES: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }

const components = useTtvComponents()
const colorScheme = useColorScheme()
const { editor, isVisible, canRun, label, run } = useEditorAction(insertTableAction, {
  editor: () => props.editor,
  hideWhenUnavailable: () => props.hideWhenUnavailable,
})
const triggerLabel = computed(() => props.label ?? label.value)
const labelId = useId()
const open = ref(false)
const size = ref<TableSize>({ rows: 1, cols: 1 })

const setOpen = (value: boolean) => {
  open.value = value
  size.value = { rows: 1, cols: 1 }
}

const clamp = (value: number) => Math.min(Math.max(value, 1), MAX)

const insert = () => {
  run(size.value)
  setOpen(false)
}

const onKeydown = (event: KeyboardEvent) => {
  const move = MOVES[event.key]

  if (move) {
    size.value = { rows: clamp(size.value.rows + move[0]), cols: clamp(size.value.cols + move[1]) }
  } else if (event.key === 'Enter' || event.key === ' ') {
    insert()
  } else {
    return
  }

  event.preventDefault()
}
</script>

<template>
  <PopoverRoot v-if="isVisible" :open="open" @update:open="setOpen">
    <ToolbarButton as-child :disabled="!canRun">
      <PopoverTrigger as-child>
        <component :is="components.Button" :disabled="!canRun" :aria-label="triggerLabel" :title="triggerLabel">
          <Table class="ttv-icon" aria-hidden="true" />
          <ChevronDown class="ttv-icon ttv-icon--sm" aria-hidden="true" />
        </component>
      </PopoverTrigger>
    </ToolbarButton>
    <PopoverPortal>
      <PopoverContent
        class="ttv-portal ttv-menu ttv-table-menu"
        :data-color-scheme="colorScheme"
        align="start"
        :side-offset="4"
        @close-auto-focus.prevent="editor?.view.focus()"
      >
        <div
          class="ttv-table-picker"
          :style="{ '--ttv-table-picker-size': MAX }"
          role="application"
          tabindex="0"
          :aria-label="triggerLabel"
          :aria-describedby="labelId"
          @keydown="onKeydown"
        >
          <template v-for="row in MAX" :key="row">
            <div
              v-for="col in MAX"
              :key="col"
              class="ttv-table-picker-cell"
              :data-row="row"
              :data-col="col"
              :data-highlighted="row <= size.rows && col <= size.cols ? '' : undefined"
              @pointerenter="size = { rows: row, cols: col }"
              @click="insert"
            />
          </template>
        </div>
        <div :id="labelId" class="ttv-table-picker-label" aria-live="polite">{{ size.rows }} × {{ size.cols }}</div>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
