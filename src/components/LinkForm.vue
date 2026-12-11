<script setup lang="ts">
import { CornerDownLeft, ExternalLink, Unlink } from '@lucide/vue'
import { onMounted, ref, useTemplateRef } from 'vue'
import { useTtvComponents } from './registry'

const props = withDefaults(defineProps<{ href?: string; placeholder?: string; autofocus?: boolean }>(), {
  href: '',
  placeholder: 'Paste a link…',
})

const emit = defineEmits<{ apply: [href: string | null]; cancel: [] }>()

const components = useTtvComponents()
const value = ref(props.href)
const input = useTemplateRef('input')

onMounted(() => props.autofocus && input.value?.focus())

const open = () => window.open(props.href, '_blank', 'noopener,noreferrer')
</script>

<template>
  <form class="ttv-link-form" @submit.prevent="emit('apply', value)" @keydown.esc="emit('cancel')">
    <input ref="input" v-model="value" class="ttv-link-input" type="text" inputmode="url" :placeholder="placeholder" aria-label="URL" />
    <component :is="components.Button" type="submit" :disabled="!value.trim()" aria-label="Apply link" title="Apply link">
      <CornerDownLeft class="ttv-icon" aria-hidden="true" />
    </component>
    <component :is="components.Button" :disabled="!href" aria-label="Open link" title="Open link" @click="open">
      <ExternalLink class="ttv-icon" aria-hidden="true" />
    </component>
    <component :is="components.Button" :disabled="!href" aria-label="Remove link" title="Remove link" @click="emit('apply', null)">
      <Unlink class="ttv-icon" aria-hidden="true" />
    </component>
  </form>
</template>
