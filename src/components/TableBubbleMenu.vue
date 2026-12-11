<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { Columns2PlusLeft, Columns2PlusRight, PanelTop, Rows2PlusBottom, Rows2PlusTop, TableCellsMerge, TableCellsSplit, Trash2 } from '@lucide/vue'
import { BubbleMenu } from '@tiptap/vue-3/menus'
import { h, type Component } from 'vue'
import { useBubbleMenu } from '../composables/useBubbleMenu'
import { useEditorAction } from '../composables/useEditorAction'
import type { EditorAction } from '../core/action'
import { useColorScheme } from '../context'
import {
  addColumnAfterAction,
  addColumnBeforeAction,
  addRowAfterAction,
  addRowBeforeAction,
  deleteColumnAction,
  deleteRowAction,
  deleteTableAction,
  findTable,
  mergeOrSplitCellsAction,
  shouldShowTableBubble,
  toggleHeaderRowAction,
} from '../core/table'
import { Columns2X, Rows2X } from './icons'
import { useTtvComponents } from './registry'

const props = defineProps<{ editor?: Editor }>()

const components = useTtvComponents()
const colorScheme = useColorScheme()
const { editor, isVisible } = useEditorAction(deleteTableAction, { editor: () => props.editor })

// Split while the cursor is in a merged cell, merge otherwise.
const MergeOrSplitIcon = () => h(editor.value?.can().splitCell() ? TableCellsSplit : TableCellsMerge)

const GROUPS: { action: EditorAction; icon: Component; toggle?: boolean }[][] = [
  [
    { action: addRowBeforeAction, icon: Rows2PlusTop },
    { action: addRowAfterAction, icon: Rows2PlusBottom },
    { action: deleteRowAction, icon: Rows2X },
  ],
  [
    { action: addColumnBeforeAction, icon: Columns2PlusLeft },
    { action: addColumnAfterAction, icon: Columns2PlusRight },
    { action: deleteColumnAction, icon: Columns2X },
  ],
  [
    { action: mergeOrSplitCellsAction, icon: MergeOrSplitIcon },
    { action: toggleHeaderRowAction, icon: PanelTop, toggle: true },
  ],
  [{ action: deleteTableAction, icon: Trash2 }],
]
const { bubble, pluginKey, shouldShow, appendTo, options, hideIfFocusLeft } = useBubbleMenu(editor, 'ttvTableBubble', shouldShowTableBubble, {
  placement: 'top',
})

// The table's top centre instead of the selection, so the menu stays put while the cursor moves between cells.
const getTableElement = () => {
  const current = editor.value!
  const table = findTable(current)
  const dom = table && (current.view.nodeDOM(table.pos) as HTMLElement | null)

  return dom ? { getBoundingClientRect: () => dom.getBoundingClientRect(), getClientRects: () => dom.getClientRects() } : null
}
</script>

<template>
  <BubbleMenu
    v-if="editor && isVisible"
    ref="bubble"
    :editor="editor"
    :plugin-key="pluginKey"
    :should-show="shouldShow"
    :append-to="appendTo"
    :options="options"
    :get-referenced-virtual-element="getTableElement"
    class="ttv-portal ttv-menu ttv-table-bubble"
    :data-color-scheme="colorScheme"
    @focusout="hideIfFocusLeft"
  >
    <template v-for="(group, index) in GROUPS" :key="index">
      <component :is="components.Separator" v-if="index" />
      <component
        :is="components.Button"
        v-for="{ action, icon, toggle } in group"
        :key="action.label"
        :disabled="!action.canRun(editor)"
        :active="action.isActive(editor)"
        :data-active-state="action.isActive(editor) ? 'on' : 'off'"
        :aria-pressed="toggle ? action.isActive(editor) : undefined"
        :aria-label="action.label"
        :title="action.label"
        @click="action.run(editor)"
      >
        <component :is="icon" class="ttv-icon" aria-hidden="true" />
      </component>
    </template>
  </BubbleMenu>
</template>
