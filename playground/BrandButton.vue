<script setup lang="ts">
defineProps<{ active?: boolean }>()
</script>

<template>
  <button type="button" class="brand-button" :class="{ 'brand-button--active': active }">
    <slot />
  </button>
</template>

<style>
.brand-button {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 2.25rem;
  padding: 0 0.75rem;
  font: inherit;
  color: #7c2d12;
  background: #fff7ed;
  border: 1px solid #fdba74;
  border-radius: 999px;
  cursor: pointer;
}

.brand-button--active {
  color: #fff;
  background: #ea580c;
  border-color: #ea580c;
}

.brand-button:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
