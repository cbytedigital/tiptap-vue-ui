/// <reference types="vitest/config" />
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'tiptap-vue-ui' },
    rolldownOptions: {
      external: [/^vue$/, /^@tiptap\//, /^reka-ui/, /^@lucide\/vue/],
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    alias: { '@cbytedigital/tiptap-vue-ui': '/src/index.ts' },
  },
})
