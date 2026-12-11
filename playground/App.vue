<script setup lang="ts">
import Image from '@tiptap/extension-image'
import { computed, reactive, ref, watchEffect } from 'vue'
import { DEFAULT_TOOLBAR, SimpleEditor, type ToolbarEntry } from 'tiptap-vue-ui'
import isolationCss from 'tiptap-vue-ui/isolation.css?inline'
import BrandButton from './BrandButton.vue'
import ClearFormattingButton from './ClearFormattingButton.vue'

const extensions = [Image.configure({ allowBase64: true })]

const BOOTSTRAP_URL = 'https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css'
const HOST_ID_CSS = '#app h1, #app h2, #app p { color: crimson; margin: 2rem 0; font-family: Georgia, serif; }'

const ITEM_NAMES = DEFAULT_TOOLBAR.flat()
const visibleItems = ref([...ITEM_NAMES])

// The default layout minus the unchecked items, plus an own item in a group of its own.
const toolbar = computed<ToolbarEntry[][]>(() => [
  ...DEFAULT_TOOLBAR.map((group) => group.filter((name) => visibleItems.value.includes(name))),
  [ClearFormattingButton],
])

const options = reactive({ bootstrap: false, hostIdCss: false, isolation: false, dark: false, brandButton: false })

const html = ref(`<h2>Tiptap in Vue</h2>
<p>Select text and try the <strong>toolbar</strong>, <em>keyboard shortcuts</em>, <code>inline code</code>, <span style="color: #2563eb">text color</span> or <span style="background-color: #fef9c3">background color</span>.</p>
<ul><li><p>Headings via the dropdown</p></li><li><p>Undo and redo</p></li></ul>
<ol><li><p>Ordered lists</p></li><li><p>A <a href="https://tiptap.dev">link</a> you can edit<br>after a hard break</p></li></ol>
<pre><code>const codeBlock = true</code></pre>
<hr>
<blockquote><p>Toggle Bootstrap 4 to see how host CSS leaks in, then turn on the isolation CSS.</p></blockquote>`)

const toggleElement = (id: string, enabled: boolean, create: () => HTMLElement) => {
  const existing = document.getElementById(id)

  if (enabled && !existing) {
    document.head.append(Object.assign(create(), { id }))
  }

  if (!enabled) {
    existing?.remove()
  }
}

const styleElement = (css: string) => Object.assign(document.createElement('style'), { textContent: css })

watchEffect(() => {
  toggleElement('bootstrap', options.bootstrap, () => Object.assign(document.createElement('link'), { rel: 'stylesheet', href: BOOTSTRAP_URL }))
  toggleElement('host-id-css', options.hostIdCss, () => styleElement(HOST_ID_CSS))
  toggleElement('isolation', options.isolation, () => styleElement(isolationCss))
  document.body.style.background = options.dark ? '#0d0e11' : ''
})
</script>

<template>
  <main class="playground">
    <fieldset class="playground__options">
      <legend>Host page</legend>
      <label><input v-model="options.bootstrap" type="checkbox" /> Load Bootstrap 4.6 CSS</label>
      <label><input v-model="options.hostIdCss" type="checkbox" /> Host CSS with ID selectors (<code>#app h1, #app p</code>)</label>
      <label><input v-model="options.isolation" type="checkbox" /> Load <code>isolation.css</code></label>
      <label><input v-model="options.dark" type="checkbox" /> Dark color scheme</label>
      <label><input v-model="options.brandButton" type="checkbox" /> Override <code>Button</code> with own component</label>
    </fieldset>

    <fieldset class="playground__options playground__options--inline">
      <legend>Toolbar items</legend>
      <label v-for="item in ITEM_NAMES" :key="item"><input v-model="visibleItems" type="checkbox" :value="item" /> {{ item }}</label>
    </fieldset>

    <SimpleEditor
      v-model="html"
      :extensions="extensions"
      :color-scheme="options.dark ? 'dark' : 'light'"
      :components="options.brandButton ? { Button: BrandButton } : undefined"
      :toolbar="toolbar"
      :key="visibleItems.join()"
      :ui="{ content: 'playground__content' }"
    />

    <details class="playground__output">
      <summary>v-model output</summary>
      <pre>{{ html }}</pre>
    </details>
  </main>
</template>

<style>
.playground {
  max-width: 48rem;
  margin: 2rem auto;
  padding: 0 1rem;
  font-family: ui-sans-serif, system-ui, sans-serif;
}

.playground__options {
  display: grid;
  gap: 0.25rem;
  margin: 0 0 1rem;
  padding: 0.75rem 1rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
}

.playground__options--inline {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
}

.playground__content {
  max-height: 60vh;
  overflow-y: auto;
}

.playground__output pre {
  white-space: pre-wrap;
  font-size: 0.75rem;
}
</style>
