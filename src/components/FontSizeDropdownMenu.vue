<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { DEFAULT_FONT_SIZES } from '../core/fontSize'
import type { TextStyleOption } from '../core/textStyle'
import TextStyleDropdownMenu from './TextStyleDropdownMenu.vue'

withDefaults(
  defineProps<{ sizes?: TextStyleOption[]; defaultLabel?: string; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>(),
  { sizes: () => DEFAULT_FONT_SIZES, defaultLabel: 'Default' },
)
</script>

<template>
  <TextStyleDropdownMenu
    type="fontSize"
    :options="sizes"
    :default-label="defaultLabel"
    :editor="editor"
    :label="label"
    :hide-when-unavailable="hideWhenUnavailable"
  />
</template>
