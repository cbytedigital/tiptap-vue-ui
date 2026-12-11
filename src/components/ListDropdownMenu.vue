<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { ChevronDown, List, ListOrdered } from '@lucide/vue'
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger, ToolbarButton } from 'reka-ui'
import { computed } from 'vue'
import { useEditorAction } from '../composables/useEditorAction'
import { useColorScheme } from '../context'
import { LIST_STYLES, listStyleAction, type ListName, type ListStyleOption } from '../core/lists'
import { nodeAction } from '../core/nodes'
import NodeButton from './NodeButton.vue'
import { useTtvComponents } from './registry'

const props = defineProps<{ type: ListName; styles?: ListStyleOption[]; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>()

const icons = { bulletList: List, orderedList: ListOrdered }

const components = useTtvComponents()
const colorScheme = useColorScheme()
const options = { editor: () => props.editor }
const styleAction = useEditorAction(() => listStyleAction(props.type), options)
const toggleAction = useEditorAction(() => nodeAction(props.type), options)
const styles = computed(() => props.styles ?? LIST_STYLES[props.type])
const canRun = computed(() => styleAction.canRun.value || toggleAction.canRun.value)
const buttonLabel = computed(() => props.label ?? toggleAction.label.value)
const title = computed(() => (toggleAction.shortcut.value ? `${buttonLabel.value} (${toggleAction.shortcut.value})` : buttonLabel.value))

// Choosing the current style takes the list away, as the toggle button did.
const choose = (value: string) => (value === styleAction.value.value ? toggleAction.run() : styleAction.run(value))
</script>

<template>
  <NodeButton v-if="!styleAction.isVisible.value" :type :editor :label :hide-when-unavailable />
  <DropdownMenuRoot v-else-if="canRun || !hideWhenUnavailable" :modal="false">
    <ToolbarButton as-child :disabled="!canRun">
      <DropdownMenuTrigger as-child>
        <component
          :is="components.Button"
          :active="styleAction.isActive.value"
          :disabled="!canRun"
          :data-active-state="styleAction.isActive.value ? 'on' : 'off'"
          :aria-label="buttonLabel"
          :title
        >
          <component :is="icons[type]" class="ttv-icon" aria-hidden="true" />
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
          v-for="option in styles"
          :key="option.value"
          class="ttv-menu-item"
          :data-active-state="option.value === styleAction.value.value ? 'on' : 'off'"
          @select="choose(option.value)"
        >
          <span class="ttv-list-style-marker" aria-hidden="true">{{ option.marker }}</span>
          <span>{{ option.label }}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
