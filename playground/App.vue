<script setup lang="ts">
import { computed, reactive, ref, watchEffect } from 'vue'
import { DEFAULT_TOOLBAR, RichTextEditor, type ToolbarEntry, type ToolbarItemName } from '@cbytedigital/tiptap-vue-ui'
import isolationCss from '@cbytedigital/tiptap-vue-ui/isolation.css?inline'
import hostThemeCss from './host-theme.css?inline'
import BrandButton from './BrandButton.vue'
import ClearFormattingButton from './ClearFormattingButton.vue'

const BOOTSTRAP_URL = 'https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css'
// Tailwind 4's reset in its `base` layer, loaded before the editor CSS like an app's own stylesheet.
const TAILWIND_CSS = '@layer theme, base, components, utilities; @import url(https://cdn.jsdelivr.net/npm/tailwindcss@4/preflight.css) layer(base);'

const GROUPS: ToolbarItemName[][] = [...DEFAULT_TOOLBAR, ['source']]
const ITEM_NAMES = GROUPS.flat()
const visibleItems = ref([...ITEM_NAMES])

const toolbar = computed<ToolbarEntry[][]>(() => [
  ...GROUPS.map((group) => group.filter((name) => visibleItems.value.includes(name))),
  [ClearFormattingButton],
])

const options = reactive({ bootstrap: false, tailwind: false, hostTheme: false, isolation: false, dark: false, brandButton: false })

const html = ref(`<h2>Tiptap in Vue</h2>
<p>Select text and try the <strong>toolbar</strong>, <em>keyboard shortcuts</em>, <code>inline code</code>, <span style="color: #2563eb">text color</span> or <span style="background-color: #fef9c3">background color</span>.</p>
<ul><li><p>Headings via the dropdown</p></li><li><p>Undo and redo</p></li></ul>
<ol><li><p>Ordered lists</p></li><li><p>A <a href="https://tiptap.dev">link</a> you can edit<br>after a hard break</p></li></ol>
<pre><code>const codeBlock = true</code></pre>
<hr>
<blockquote><p>Toggle Bootstrap 4 to see how host CSS leaks in, then turn on the isolation CSS.</p></blockquote>`)

const toggleElement = (id: string, enabled: boolean, create: () => HTMLElement, first = false) => {
  const existing = document.getElementById(id)

  if (enabled && !existing) {
    document.head[first ? 'prepend' : 'append'](Object.assign(create(), { id }))
  }

  if (!enabled) {
    existing?.remove()
  }
}

const styleElement = (css: string) => Object.assign(document.createElement('style'), { textContent: css })

watchEffect(() => {
  toggleElement('bootstrap', options.bootstrap, () => Object.assign(document.createElement('link'), { rel: 'stylesheet', href: BOOTSTRAP_URL }))
  toggleElement('tailwind', options.tailwind, () => styleElement(TAILWIND_CSS), true)
  toggleElement('host-id-css', options.hostTheme, () => styleElement(hostThemeCss))
  toggleElement('isolation', options.isolation, () => styleElement(isolationCss))
  document.documentElement.classList.toggle('dark', options.dark)
})
</script>

<template>
  <div class="page">
    <header class="page__header">
      <span class="page__brand">tiptap-vue-ui</span>
    </header>

    <section class="hero">
      <h1 class="hero__title">A portable toolbar for Tiptap&nbsp;3 in Vue</h1>
      <p class="hero__lead">
        Drop a complete rich text editor into any Vue 3 app. Headless reka-ui primitives and plain CSS: no Tailwind, no design system,
        and it holds up on host pages with their own global styles.
      </p>
      <code class="hero__install">npm install @cbytedigital/tiptap-vue-ui</code>
    </section>

    <ul class="features">
      <li><strong>Batteries included</strong> Headings, lists, links, tables, images, colors and more.</li>
      <li><strong>Configurable toolbar</strong> Pick, reorder and group items, or add your own buttons.</li>
      <li><strong>Theme with CSS variables</strong> <code>--ttv-*</code> in <code>@layer ttv</code>, light and dark.</li>
    </ul>

    <main class="demo">
      <h2 class="demo__title">Try it</h2>

      <div class="demo__settings">
        <fieldset class="options">
          <legend>Host page</legend>
          <label><input v-model="options.bootstrap" type="checkbox" /> Load Bootstrap 4.6 CSS</label>
          <label><input v-model="options.tailwind" type="checkbox" /> Load Tailwind 4 CSS (Preflight)</label>
          <label><input v-model="options.hostTheme" type="checkbox" /> Site theme with ID selectors (<code>#app h2, #app p</code>)</label>
          <label><input v-model="options.isolation" type="checkbox" /> Load <code>isolation.css</code></label>
          <label><input v-model="options.dark" type="checkbox" /> Dark color scheme</label>
          <label><input v-model="options.brandButton" type="checkbox" /> Use the app's own <code>Button</code> component</label>
        </fieldset>

        <fieldset class="options options--chips">
          <legend>Toolbar items</legend>
          <label v-for="item in ITEM_NAMES" :key="item"><input v-model="visibleItems" type="checkbox" :value="item" /> {{ item }}</label>
        </fieldset>
      </div>

      <RichTextEditor
        v-model="html"
        :color-scheme="options.dark ? 'dark' : 'light'"
        :components="options.brandButton ? { Button: BrandButton } : undefined"
        :toolbar="toolbar"
        :key="visibleItems.join()"
        :ui="{ content: 'demo__content' }"
      />

      <details class="demo__output">
        <summary>v-model output</summary>
        <pre>{{ html }}</pre>
      </details>
    </main>

    <footer class="page__footer">MIT licensed · Built on <a href="https://tiptap.dev">Tiptap</a> and <a href="https://reka-ui.com">reka-ui</a></footer>
  </div>
</template>

<style>
:root {
  --page-bg: #f7f8fa;
  --page-surface: #ffffff;
  --page-fg: #1f2328;
  --page-muted: #6b7280;
  --page-border: #e5e7eb;
  --page-accent: #2952cc;
  --page-accent-bg: #eaf0ff;
  color-scheme: light;
}

:root.dark {
  --page-bg: #0d0e11;
  --page-surface: #17181c;
  --page-fg: #e6e7ea;
  --page-muted: #9ca3af;
  --page-border: #2c2e35;
  --page-accent: #a9bfff;
  --page-accent-bg: #23305a;
  color-scheme: dark;
}

:root body {
  margin: 0;
  background: var(--page-bg);
  color: var(--page-fg);
}

.page {
  color: var(--page-fg);
  max-width: 48rem;
  margin: 0 auto;
  padding: 1.5rem 1rem 3rem;
  font: 1rem/1.6 ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
}

.page code {
  color: inherit;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875em;
}

.page__header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.page__brand {
  font-weight: 600;
}


.hero {
  padding: 4rem 0 2.5rem;
  text-align: center;
}

.hero__title {
  margin: 0 0 1rem;
  font-size: clamp(2rem, 5vw, 3rem);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.02em;
}

.hero__lead {
  max-width: 38rem;
  margin: 0 auto 1.5rem;
  font-size: 1.125rem;
  color: var(--page-muted);
}

.hero__install {
  display: inline-block;
  padding: 0.5rem 1rem;
  background: var(--page-surface);
  border: 1px solid var(--page-border);
  border-radius: 0.5rem;
}

.features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
  gap: 1rem;
  margin: 0 0 3rem;
  padding: 0;
  list-style: none;
  font-size: 0.9375rem;
  color: var(--page-muted);
}

.features li {
  padding: 1rem 1.25rem;
  background: var(--page-surface);
  border: 1px solid var(--page-border);
  border-radius: 0.75rem;
}

.features strong {
  display: block;
  color: var(--page-fg);
}

.demo__title {
  margin: 0 0 1rem;
  font-weight: 700;
  font-size: 1.5rem;
}

.demo__settings {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr));
  align-items: start;
  gap: 1rem;
  margin-bottom: 1rem;
}

.options {
  display: grid;
  align-content: start;
  gap: 0.25rem;
  margin: 0;
  padding: 0.75rem 1rem 1rem;
  font-size: 0.875rem;
  background: var(--page-surface);
  border: 1px solid var(--page-border);
  border-radius: 0.75rem;
}

.options legend {
  width: auto;
  margin: 0;
  padding: 0 0.25rem;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--page-muted);
}

.options label {
  margin: 0;
}

.options input {
  accent-color: var(--page-accent);
}

.options--chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.options--chips label {
  padding: 0.125rem 0.625rem;
  cursor: pointer;
  border: 1px solid var(--page-border);
  border-radius: 999px;
}

.options--chips input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}

.options--chips label:has(:focus-visible) {
  outline: 2px solid var(--page-accent);
  outline-offset: 2px;
}

.options--chips label:has(:checked) {
  color: var(--page-accent);
  background: var(--page-accent-bg);
  border-color: transparent;
}

.demo__content {
  max-height: 60vh;
  overflow-y: auto;
}

.demo__output {
  margin-top: 1rem;
  font-size: 0.875rem;
  color: var(--page-muted);
}

.demo__output summary {
  cursor: pointer;
}

.demo__output pre {
  padding: 1rem;
  white-space: pre-wrap;
  font-size: 0.75rem;
  background: var(--page-surface);
  border: 1px solid var(--page-border);
  border-radius: 0.5rem;
}

.page__footer {
  margin-top: 4rem;
  font-size: 0.875rem;
  text-align: center;
  color: var(--page-muted);
}

.page__footer a {
  color: inherit;
}
</style>
