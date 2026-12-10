<script setup lang="ts">
defineProps<{ active?: boolean }>()
</script>

<template>
  <button type="button" class="ttv-button">
    <slot />
  </button>
</template>
