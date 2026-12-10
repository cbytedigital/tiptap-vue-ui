<script setup lang="ts">
import { ToolbarButton } from 'reka-ui'
import { useTtvComponents } from './registry'

defineOptions({ inheritAttrs: false })
defineProps<{ active?: boolean; disabled?: boolean }>()

const components = useTtvComponents()
</script>

<template>
  <ToolbarButton as-child :disabled="disabled">
    <component
      :is="components.Button"
      v-bind="$attrs"
      :active="active"
      :disabled="disabled"
      :data-active-state="active ? 'on' : 'off'"
    >
      <slot />
    </component>
  </ToolbarButton>
</template>
