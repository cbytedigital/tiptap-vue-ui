<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { ChevronDown, Heading, Heading1, Heading2, Heading3, Heading4, Heading5, Heading6, Pilcrow } from '@lucide/vue'
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger, ToolbarButton } from 'reka-ui'
import { computed } from 'vue'
import { useEditorAction } from '../composables/useEditorAction'
import type { EditorAction } from '../core/action'
import { useColorScheme } from '../context'
import { headingAction, paragraphAction, type HeadingLevel } from '../core/headings'
import { useTtvComponents } from './registry'

const props = withDefaults(defineProps<{ levels?: HeadingLevel[]; paragraph?: boolean; editor?: Editor; label?: string }>(), {
  levels: () => [1, 2, 3, 4],
  paragraph: true,
  label: 'Heading',
})

const icons = { 1: Heading1, 2: Heading2, 3: Heading3, 4: Heading4, 5: Heading5, 6: Heading6 }

const components = useTtvComponents()
const colorScheme = useColorScheme()
const useMenuAction = (action: EditorAction) => useEditorAction(action, { editor: () => props.editor })
const headings = props.levels.map((level) => ({ key: level, icon: icons[level], ...useMenuAction(headingAction(level)) }))
const paragraph = { key: 'paragraph', icon: Pilcrow, ...useMenuAction(paragraphAction) }
const items = props.paragraph ? [paragraph, ...headings] : headings
const activeHeading = computed(() => headings.find((item) => item.isActive.value))
const triggerIcon = computed(() => activeHeading.value?.icon ?? (paragraph.isActive.value ? Pilcrow : Heading))
const canRunAny = computed(() => items.some((item) => item.canRun.value))
</script>

<template>
  <DropdownMenuRoot v-if="headings[0]?.isVisible.value" :modal="false">
    <ToolbarButton as-child :disabled="!canRunAny">
      <DropdownMenuTrigger as-child>
        <component
          :is="components.Button"
          :active="!!activeHeading"
          :disabled="!canRunAny"
          :data-active-state="activeHeading ? 'on' : 'off'"
          :aria-label="label"
          :title="label"
        >
          <component :is="triggerIcon" class="ttv-icon" aria-hidden="true" />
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
          v-for="item in items"
          :key="item.key"
          class="ttv-menu-item"
          :disabled="!item.canRun.value"
          :data-active-state="item.isActive.value ? 'on' : 'off'"
          @select="item.run()"
        >
          <component :is="item.icon" class="ttv-icon" aria-hidden="true" />
          <span>{{ item.label.value }}</span>
          <kbd class="ttv-shortcut">{{ item.shortcut.value }}</kbd>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
