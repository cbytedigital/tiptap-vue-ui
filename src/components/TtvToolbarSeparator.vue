<script setup lang="ts">
import { ToolbarSeparator } from 'reka-ui'
import { useTtvComponents } from './registry'

const components = useTtvComponents()
</script>

<template>
  <ToolbarSeparator as-child>
    <component :is="components.Separator" />
  </ToolbarSeparator>
</template>
