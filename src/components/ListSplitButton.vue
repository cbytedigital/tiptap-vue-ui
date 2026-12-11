<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { ChevronDown } from '@lucide/vue'
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger, ToolbarButton } from 'reka-ui'
import { computed } from 'vue'
import { useEditorAction } from '../composables/useEditorAction'
import { useColorScheme } from '../context'
import { LIST_STYLES, listStyleAction, type ListName, type ListStyleOption } from '../core/lists'
import NodeButton from './NodeButton.vue'
import { useTtvComponents } from './registry'

const props = defineProps<{ type: ListName; styles?: ListStyleOption[]; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>()

const components = useTtvComponents()
const colorScheme = useColorScheme()
const { isVisible, canRun, value, label: styleLabel, run } = useEditorAction(() => listStyleAction(props.type), {
  editor: () => props.editor,
  hideWhenUnavailable: () => props.hideWhenUnavailable,
})
const styles = computed(() => props.styles ?? LIST_STYLES[props.type])
</script>

<template>
  <span class="ttv-split-button">
    <NodeButton :type :editor :label :hide-when-unavailable />
    <DropdownMenuRoot v-if="isVisible" :modal="false">
      <ToolbarButton as-child :disabled="!canRun">
        <DropdownMenuTrigger as-child>
          <component :is="components.Button" :disabled="!canRun" :aria-label="styleLabel" :title="styleLabel">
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
            v-for="style in styles"
            :key="style.value"
            class="ttv-menu-item"
            :data-active-state="style.value === value ? 'on' : 'off'"
            @select="run(style.value)"
          >
            <span class="ttv-list-style-marker" aria-hidden="true">{{ style.marker }}</span>
            <span>{{ style.label }}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </span>
</template>
