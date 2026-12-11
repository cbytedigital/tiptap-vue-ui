<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { DEFAULT_FONT_FAMILIES, type FontFamilyOption } from '../core/fontFamily'
import TextStyleDropdownMenu from './TextStyleDropdownMenu.vue'

withDefaults(
  defineProps<{ fonts?: FontFamilyOption[]; defaultLabel?: string; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>(),
  { fonts: () => DEFAULT_FONT_FAMILIES, defaultLabel: 'Default' },
)
</script>

<template>
  <TextStyleDropdownMenu
    type="fontFamily"
    :options="fonts"
    :default-label="defaultLabel"
    :editor="editor"
    :label="label"
    :hide-when-unavailable="hideWhenUnavailable"
  />
</template>
