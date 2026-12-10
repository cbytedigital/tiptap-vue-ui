import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const src = (path: string) => fileURLToPath(new URL(`../src/${path}`, import.meta.url))

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [vue()],
  resolve: {
    alias: [
      { find: /^tiptap-vue-ui\/(style|isolation)\.css$/, replacement: src('styles/$1.css') },
      { find: /^tiptap-vue-ui$/, replacement: src('index.ts') },
    ],
  },
})
