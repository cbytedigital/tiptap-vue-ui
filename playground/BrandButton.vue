<script setup lang="ts">
// Stands in for the host app's own design-system button.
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
  justify-content: center;
  gap: 0.125rem;
  min-width: 2.25rem;
  height: 2.25rem;
  padding: 0 0.5rem;
  font: inherit;
  font-weight: 500;
  color: light-dark(#3f3f46, #d4d4d8);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 0.375rem;
  cursor: pointer;
  transition: background-color 150ms, color 150ms, box-shadow 150ms;
}

.brand-button:hover:not(:disabled, .brand-button--active) {
  color: light-dark(#18181b, #fafafa);
  background: light-dark(#f4f4f5, #27272a);
}

.brand-button--active {
  color: light-dark(#5b21b6, #c4b5fd);
  background: light-dark(#f5f3ff, #2e1065);
  border-color: light-dark(#ddd6fe, #4c1d95);
}

.brand-button:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px light-dark(#fff, #18181b), 0 0 0 4px #7c3aed;
}

.brand-button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
