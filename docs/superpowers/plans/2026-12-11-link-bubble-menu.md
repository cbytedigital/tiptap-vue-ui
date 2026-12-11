# Link Bubble Menu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A floating menu below a link (when the cursor is in it) to open, edit or remove that link, rendered automatically by `SimpleEditor` when the `link` toolbar item is visible.

**Architecture:** Two pure-ish helpers in `src/core/link.ts` decide when the bubble applies. The URL form of `LinkPopover` moves into a shared `LinkForm.vue`. A new `LinkBubbleMenu.vue` wraps Tiptap's `BubbleMenu` (`@tiptap/vue-3/menus`) with a preview/edit state and one focus rule that hides it when focus leaves both menu and editor.

**Tech Stack:** Vue 3.5 (`<script setup>`), Tiptap 3.35 (`@tiptap/core`, `@tiptap/vue-3/menus`, `@tiptap/pm/state`), reka-ui, `@lucide/vue`, Vitest 5 + jsdom + `@vue/test-utils`.

**Spec:** `docs/superpowers/specs/2026-12-11-link-bubble-menu-design.md`

---

## Before you start

- The working tree must be clean apart from this plan: `git status --short` should list nothing else. The branch `TTV-1-tiptap-toolbar-elements` had uncommitted work (NodeButton, LinkPopover, toolbar items). It must be committed (or moved to its own branch) by its owner **before** Task 1, otherwise the commits below would sweep it in. Do not commit it yourself.
- Run `npm test` once: everything must pass before you change anything.
- Commit messages: `TTV-1: <imperative sentence>`, one line, English, no trailers.

## Codebase orientation

- `src/core/*.ts`: framework-free helpers taking an `Editor` (`@tiptap/core`). `src/composables/use*.ts`: Vue wrappers around them; `useLink()` returns `{ editor, canSet, isVisible, activeLink, label, setLink }` and falls back to the editor injected by `SimpleEditor`.
- `src/components/registry.ts`: `useTtvComponents()` returns `{ Button, Separator }`; hosts may override `Button`. Always render buttons as `<component :is="components.Button" …>`.
- `src/context.ts`: `useColorScheme()` gives `'light' | 'dark'`. CSS tokens apply under `.ttv-root` or `.ttv-portal` with `data-color-scheme`.
- Styles live in `src/styles/style.css` inside `@layer ttv`; `src/styles/isolation.css` resets host CSS for the package's own elements.
- Tests: `tests/marks.test.ts` (helpers, including the `link helpers` block), `tests/SimpleEditor.test.ts` (component tests; `mountEditor(props)` mounts and selects all, `nextFrames()` waits two animation frames).
- Tiptap behaviour this plan relies on (verified in `node_modules`):
  - `editor.commands.focus()` (also inside `chain().focus()`) focuses in a `requestAnimationFrame`, not synchronously.
  - The bubble plugin appends its element on show and **removes it from the DOM** on hide, so "hidden" means `document.querySelector('.ttv-link-bubble') === null`.
  - The plugin debounces updates by 250 ms only for non-empty selections; tests use a collapsed cursor.
  - `tr.setMeta(pluginKey, 'hide')` hides the menu.
  - `getMarkRange` (`@tiptap/core`) also matches a cursor right *before* a link, hence the `isActive('link')` guard below.
  - The plugin re-positions only on scroll events of `options.scrollTarget` (default `window`), read once when the plugin registers (a `nextTick` after mount).
  - jsdom has no `Range.prototype.getClientRects`/`getBoundingClientRect`; the plugin needs them as soon as the bubble shows, so the component tests stub them.

## File map

| File | Change | Responsibility |
| --- | --- | --- |
| `src/core/link.ts` | modify | add `getLinkRange`, `shouldShowLinkBubble` |
| `src/components/LinkForm.vue` | create | URL input + Apply/Open/Remove, emits only |
| `src/components/LinkPopover.vue` | modify | render `LinkForm` instead of its own form |
| `src/components/LinkBubbleMenu.vue` | create | bubble: preview/edit state, focus rule |
| `src/components/SimpleEditor.vue` | modify | render `LinkBubbleMenu` when `'link'` is a toolbar item |
| `src/index.ts` | modify | export `LinkForm`, `LinkBubbleMenu` |
| `src/styles/style.css`, `src/styles/isolation.css` | modify | bubble layout, host-CSS reset for the href |
| `package.json` | modify | `@floating-ui/dom` peer dependency |
| `README.md` | modify | document the bubble |
| `tests/marks.test.ts`, `tests/SimpleEditor.test.ts` | modify | tests |

---

### Task 1: Link range helpers

**Files:**
- Modify: `src/core/link.ts`
- Test: `tests/marks.test.ts`

- [ ] **Step 1: Write the failing tests**

In `tests/marks.test.ts`, change the imports at the top to:

```ts
import { Editor, type EditorOptions } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { afterEach, describe, expect, it } from 'vitest'
import { getActiveLink, getLinkRange, normalizeHref, setLink, shouldShowLinkBubble } from '../src/core/link'
```

Append at the end of the file:

```ts
describe('link bubble helpers', () => {
  // "Go to " = 1–7, "site a" = 7–13, " or " = 13–17, "site b" = 17–23
  const LINKS = '<p>Go to <a href="https://a.dev">site a</a> or <a href="https://b.dev">site b</a> now</p>'

  /** `hasFocus()` reads `document.activeElement`, so these editors are mounted and focused. */
  const createMountedEditor = (options: Partial<EditorOptions> = {}) => {
    editor = new Editor({
      element: document.body.appendChild(document.createElement('div')),
      extensions: [StarterKit],
      content: LINKS,
      ...options,
    })
    editor.view.focus()

    return editor
  }

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('finds the range of the link around the selection', () => {
    createMountedEditor()

    editor.commands.setTextSelection(9)
    expect(getLinkRange(editor)).toEqual({ from: 7, to: 13 })

    editor.commands.setTextSelection(3)
    expect(getLinkRange(editor)).toBeUndefined()
  })

  it('ignores a cursor right before a link and a selection across two links', () => {
    createMountedEditor()

    editor.commands.setTextSelection(7)
    expect(getLinkRange(editor)).toBeUndefined()

    editor.commands.setTextSelection({ from: 9, to: 19 })
    expect(getLinkRange(editor)).toBeUndefined()
  })

  it('shows the bubble only in a focused, editable editor with the cursor in a link', () => {
    createMountedEditor()
    editor.commands.setTextSelection(9)
    expect(shouldShowLinkBubble(editor)).toBe(true)

    editor.view.dom.blur()
    expect(shouldShowLinkBubble(editor)).toBe(false)

    editor.view.focus()
    editor.setEditable(false)
    expect(shouldShowLinkBubble(editor)).toBe(false)
  })

  it('never shows the bubble without the link extension', () => {
    createMountedEditor({ extensions: [StarterKit.configure({ link: false })] })
    editor.commands.setTextSelection(9)

    expect(shouldShowLinkBubble(editor)).toBe(false)
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/marks.test.ts`
Expected: FAIL; `getLinkRange is not a function` (or a TypeScript/import error naming `getLinkRange`).

- [ ] **Step 3: Implement the helpers**

In `src/core/link.ts`, replace the first line

```ts
import type { Editor } from '@tiptap/core'
```

with

```ts
import { getMarkRange, type Editor } from '@tiptap/core'
```

and append at the end of the file:

```ts
/**
 * The range of the link around the selection. Undefined when the selection leaves that link, and for a cursor
 * right before a link: `getMarkRange` matches there too, but `setLink` would insert a new link instead of editing.
 */
export const getLinkRange = (editor: Editor) => {
  const { $from, to } = editor.state.selection
  const type = editor.schema.marks.link
  const range = type && editor.isActive('link') ? getMarkRange($from, type) : undefined

  return range && to <= range.to ? range : undefined
}

/** Whether the link bubble applies: an editable, focused editor with the selection inside one link. */
export const shouldShowLinkBubble = (editor: Editor) => editor.isEditable && editor.view.hasFocus() && !!getLinkRange(editor)
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/marks.test.ts`
Expected: PASS (all tests in the file, including the existing `link helpers`).

- [ ] **Step 5: Commit**

```bash
git add src/core/link.ts tests/marks.test.ts
git commit -m "TTV-1: Add link range helpers for the link bubble menu"
```

---

### Task 2: Extract `LinkForm` from `LinkPopover`

A pure refactor: the existing test `links the selection from the link popover` (in `tests/SimpleEditor.test.ts`) is the safety net and must keep passing unchanged.

**Files:**
- Create: `src/components/LinkForm.vue`
- Modify: `src/components/LinkPopover.vue`, `src/index.ts`

- [ ] **Step 1: Create `src/components/LinkForm.vue`**

```vue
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
```

Escape is not `.prevent`ed on purpose: reka-ui's popover closes itself on Escape and must still see the event.

- [ ] **Step 2: Replace `src/components/LinkPopover.vue` with**

```vue
<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { Link } from '@lucide/vue'
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger, ToolbarButton } from 'reka-ui'
import { computed, ref } from 'vue'
import { useLink } from '../composables/useLink'
import { useColorScheme } from '../context'
import LinkForm from './LinkForm.vue'
import { useTtvComponents } from './registry'

const props = defineProps<{ placeholder?: string; editor?: Editor; label?: string; hideWhenUnavailable?: boolean }>()

const components = useTtvComponents()
const colorScheme = useColorScheme()
const { editor, isVisible, canSet, activeLink, label, setLink } = useLink({
  editor: () => props.editor,
  hideWhenUnavailable: props.hideWhenUnavailable,
})
const triggerLabel = computed(() => props.label ?? label.value)
const open = ref(false)

const apply = (value: string | null) => {
  setLink(value)
  open.value = false
}
</script>

<template>
  <PopoverRoot v-if="isVisible" v-model:open="open">
    <ToolbarButton as-child :disabled="!canSet">
      <PopoverTrigger as-child>
        <component
          :is="components.Button"
          :active="!!activeLink"
          :disabled="!canSet"
          :data-active-state="activeLink ? 'on' : 'off'"
          :aria-label="triggerLabel"
          :title="triggerLabel"
        >
          <Link class="ttv-icon" aria-hidden="true" />
        </component>
      </PopoverTrigger>
    </ToolbarButton>
    <PopoverPortal>
      <PopoverContent
        class="ttv-portal ttv-menu ttv-link-popover"
        :data-color-scheme="colorScheme"
        align="start"
        :side-offset="4"
        @close-auto-focus.prevent="editor?.commands.focus()"
      >
        <LinkForm :href="activeLink" :placeholder="placeholder" @apply="apply" />
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
```

What changed: the form moved to `LinkForm`; the `placeholder` default moved with it (an `undefined` prop falls back to `LinkForm`'s default); the `href` ref and the `watch(open, …)` that reset it are gone, because `PopoverContent` unmounts when closed and `LinkForm` initialises its input from `href` on every mount; `openLink` moved into `LinkForm`.

- [ ] **Step 3: Export `LinkForm`**

In `src/index.ts`, after the line `export { default as LinkPopover } from './components/LinkPopover.vue'` add:

```ts
export { default as LinkForm } from './components/LinkForm.vue'
```

(Keep the alphabetical order of the export block: `LinkForm` goes *before* `LinkPopover`.)

- [ ] **Step 4: Run tests and type check**

Run: `npm test && npm run typecheck`
Expected: all tests PASS (notably `links the selection from the link popover`), no type errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/LinkForm.vue src/components/LinkPopover.vue src/index.ts
git commit -m "TTV-1: Extract LinkForm from LinkPopover"
```

---

### Task 3: `LinkBubbleMenu` with preview and edit mode

**Files:**
- Create: `src/components/LinkBubbleMenu.vue`
- Modify: `src/components/SimpleEditor.vue`, `src/index.ts`
- Test: `tests/SimpleEditor.test.ts`

- [ ] **Step 1: Write the failing tests**

In `tests/SimpleEditor.test.ts`, add below the existing `import SimpleEditor …` line:

```ts
import LinkBubbleMenu from '../src/components/LinkBubbleMenu.vue'
```

Append at the end of the file:

```ts
describe('link bubble menu', () => {
  // jsdom has no layout: the plugin positions the bubble from the cursor's Range rects.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList
  Range.prototype.getBoundingClientRect = () => new DOMRect()

  // "Visit " = 1–7, "Tiptap" (linked) = 7–13
  const LINKED = '<p>Visit <a href="https://tiptap.dev">Tiptap</a> today</p>'

  const bubble = () => document.querySelector<HTMLElement>('.ttv-link-bubble')
  const bubbleButton = (label: string) => bubble()!.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!

  /** Focuses the editor, then puts a collapsed cursor at `pos` (collapsed: the plugin debounces ranges by 250 ms). */
  const placeCursor = async (wrapper: Awaited<ReturnType<typeof mountEditor>>, pos = 9) => {
    const editor = wrapper.vm.editor!
    editor.view.focus()
    editor.commands.setTextSelection(pos)
    await nextFrames()
  }

  const submitUrl = async (url: string) => {
    const input = bubble()!.querySelector<HTMLInputElement>('.ttv-link-input')!
    input.value = url
    input.dispatchEvent(new Event('input'))
    input.form!.requestSubmit()
    await nextFrames()
  }

  it('shows the href with edit and remove, inside the root but outside the content', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    const menu = bubble()!
    expect(menu.querySelector('a.ttv-link-href')?.getAttribute('href')).toBe('https://tiptap.dev')
    expect(menu.querySelector('button[aria-label="Edit link"]')).not.toBeNull()
    expect(menu.querySelector('button[aria-label="Remove link"]')).not.toBeNull()
    expect(menu.closest('.ttv-root')).not.toBeNull()
    expect(menu.closest('.ttv-content')).toBeNull()
    wrapper.unmount()
  })

  it('stays hidden while the cursor is outside a link', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper, 3)

    expect(bubble()).toBeNull()
    wrapper.unmount()
  })

  it('is only rendered when the link toolbar item is visible', async () => {
    const withLink = await mountEditor()
    expect(withLink.findComponent(LinkBubbleMenu).exists()).toBe(true)
    withLink.unmount()

    const withoutLink = await mountEditor({ toolbarItems: ['bold'] })
    expect(withoutLink.findComponent(LinkBubbleMenu).exists()).toBe(false)
    withoutLink.unmount()
  })

  it('edits the link and returns to the preview', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    bubbleButton('Edit link').click()
    await nextFrames()
    const input = bubble()!.querySelector<HTMLInputElement>('.ttv-link-input')!
    expect(input.value).toBe('https://tiptap.dev')
    expect(document.activeElement).toBe(input)

    await submitUrl('vuejs.org')

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toContain('href="https://vuejs.org">Tiptap</a>')
    expect(bubble()!.querySelector('.ttv-link-input')).toBeNull()
    expect(bubble()!.querySelector('a.ttv-link-href')?.getAttribute('href')).toBe('https://vuejs.org')
    wrapper.unmount()
  })

  it('keeps the form open when the url is refused', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    bubbleButton('Edit link').click()
    await nextFrames()
    await submitUrl('javascript:alert(1)')

    expect(bubble()!.querySelector<HTMLInputElement>('.ttv-link-input')?.value).toBe('javascript:alert(1)')
    expect(wrapper.vm.editor!.getHTML()).toContain('href="https://tiptap.dev"')
    wrapper.unmount()
  })

  it('leaves edit mode on Escape and focuses the editor', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    bubbleButton('Edit link').click()
    await nextFrames()
    bubble()!.querySelector('.ttv-link-input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextFrames()

    expect(wrapper.vm.editor!.view.hasFocus()).toBe(true)
    expect(bubble()!.querySelector('.ttv-link-input')).toBeNull()
    wrapper.unmount()
  })

  it('removes the whole link', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    bubbleButton('Remove link').click()
    await nextFrames()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['<p>Visit Tiptap today</p>'])
    wrapper.unmount()
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/SimpleEditor.test.ts`
Expected: FAIL; the import of `../src/components/LinkBubbleMenu.vue` cannot be resolved.

- [ ] **Step 3: Create `src/components/LinkBubbleMenu.vue`**

```vue
<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { Pencil, Unlink } from '@lucide/vue'
import { PluginKey } from '@tiptap/pm/state'
import { BubbleMenu } from '@tiptap/vue-3/menus'
import { computed, ref, watch } from 'vue'
import { useLink } from '../composables/useLink'
import { useColorScheme } from '../context'
import { getLinkRange, shouldShowLinkBubble } from '../core/link'
import LinkForm from './LinkForm.vue'
import { useTtvComponents } from './registry'

const props = defineProps<{ editor?: Editor }>()

const components = useTtvComponents()
const colorScheme = useColorScheme()
const { editor, isVisible, activeLink, setLink } = useLink({ editor: () => props.editor })

// One instance per editor: Tiptap's unregisterPlugin matches keys by prefix.
const pluginKey = new PluginKey('ttvLinkBubble')
const editing = ref(false)

// Back to the preview whenever the cursor moves into a different link.
watch(
  () => editor.value && getLinkRange(editor.value)?.from,
  () => (editing.value = false),
)

// Focus inside the menu (the edit input, a button) keeps it open: the editor has blurred by then.
const shouldShow = ({ editor, element }: { editor: Editor; element: HTMLElement }) =>
  element.contains(document.activeElement) || shouldShowLinkBubble(editor)

// Inside SimpleEditor: in .ttv-root (tokens, colour scheme) but outside .ttv-content (no content typography).
const appendTo = () => {
  const dom = editor.value!.view.dom

  return dom.closest<HTMLElement>('.ttv-root') ?? dom.parentElement!
}

const options = {
  placement: 'bottom-start' as const,
  offset: 6,
  // Getters: the plugin copies these when it registers, after EditorContent has moved view.dom into its container.
  // Hide while the link is scrolled out of the content container, instead of floating over the sticky toolbar
  // (without a boundary floating-ui only checks the viewport: the plugin's virtual reference has no context element).
  get hide() {
    return { boundary: editor.value?.view.dom.parentElement ?? ('clippingAncestors' as const) }
  },
  // The bubble sits outside the content's scroll container, so follow that container's scrolling.
  get scrollTarget() {
    return editor.value?.view.dom.parentElement ?? window
  },
  onHide: () => (editing.value = false),
}

const apply = (value: string | null) => {
  // setLink focuses the editor before we leave edit mode; a refused url keeps the form open.
  if (setLink(value)) {
    editing.value = false
  }
}

const cancel = () => {
  editor.value?.commands.focus()
  editing.value = false
}

const href = computed(() => activeLink.value ?? '')
</script>

<template>
  <BubbleMenu
    v-if="editor && isVisible"
    :editor="editor"
    :plugin-key="pluginKey"
    :should-show="shouldShow"
    :append-to="appendTo"
    :options="options"
    class="ttv-portal ttv-menu ttv-link-bubble"
    :data-color-scheme="colorScheme"
  >
    <LinkForm v-if="editing" :href="href" autofocus @apply="apply" @cancel="cancel" />
    <template v-else>
      <a class="ttv-link-href" :href="href" target="_blank" rel="noopener noreferrer" :title="href">{{ href }}</a>
      <component :is="components.Button" aria-label="Edit link" title="Edit link" @click="editing = true">
        <Pencil class="ttv-icon" aria-hidden="true" />
      </component>
      <component :is="components.Button" aria-label="Remove link" title="Remove link" @click="setLink(null)">
        <Unlink class="ttv-icon" aria-hidden="true" />
      </component>
    </template>
  </BubbleMenu>
</template>
```

Notes for the implementer:
- `ttv-portal` + `data-color-scheme` make the `--ttv-*` tokens apply even when the bubble is used outside `SimpleEditor` (then `appendTo` falls back to the editor's parent).
- Window scrolling needs no listener: the bubble is absolutely positioned inside `.ttv-root` and scrolls along with it. Only a scroll container between `view.dom` and `.ttv-root` (`.ttv-content`, e.g. via `ui.content`) needs `scrollTarget`.
- `BubbleMenu` registers its plugin once, on mount, with the props of that moment; that is why it is guarded by `v-if="editor && isVisible"` instead of receiving a possibly-undefined editor.

- [ ] **Step 4: Render it from `SimpleEditor`**

In `src/components/SimpleEditor.vue`:

1. Add the import next to the other component imports (alphabetical, after `ImageUploadButton`):

```ts
import LinkBubbleMenu from './LinkBubbleMenu.vue'
```

2. In the template, directly after the `<EditorContent … />` line, add:

```vue
    <LinkBubbleMenu v-if="toolbarItems.includes('link')" />
```

- [ ] **Step 5: Export it**

In `src/index.ts`, add (alphabetically, before `LinkForm`):

```ts
export { default as LinkBubbleMenu } from './components/LinkBubbleMenu.vue'
```

- [ ] **Step 6: Run tests and type check**

Run: `npm test && npm run typecheck`
Expected: all tests PASS, no type errors.

If `vue-tsc` complains that the `shouldShow` function type is incompatible, type the parameter via the plugin instead:
`import type { BubbleMenuPluginProps } from '@tiptap/extension-bubble-menu'` and
`const shouldShow: NonNullable<BubbleMenuPluginProps['shouldShow']> = ({ editor, element }) => …`.

- [ ] **Step 7: Commit**

```bash
git add src/components/LinkBubbleMenu.vue src/components/SimpleEditor.vue src/index.ts tests/SimpleEditor.test.ts
git commit -m "TTV-1: Add link bubble menu with preview and edit mode"
```

---

### Task 4: Hide the bubble when focus leaves menu and editor

Without this, the bubble stays open after focus moves into the menu and then elsewhere (the plugin only re-checks on editor transactions and editor focus), and after the editor blurs to a toolbar button (the plugin skips hiding for anything inside the menu's parent, which is now `.ttv-root`).

**Files:**
- Modify: `src/components/LinkBubbleMenu.vue`
- Test: `tests/SimpleEditor.test.ts`

- [ ] **Step 1: Write the failing tests**

Inside the `describe('link bubble menu', …)` block in `tests/SimpleEditor.test.ts`, append:

```ts
  it('hides when focus moves from the menu to outside the editor', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    bubbleButton('Edit link').focus()
    await nextFrames()
    expect(bubble()).not.toBeNull()

    document.body.appendChild(document.createElement('button')).focus()
    await nextFrames()

    expect(bubble()).toBeNull()
    wrapper.unmount()
  })

  it('hides when focus moves from the editor to a toolbar button', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)
    expect(bubble()).not.toBeNull()

    wrapper.get<HTMLButtonElement>('button[aria-label="Bold"]').element.focus()
    await nextFrames()

    expect(bubble()).toBeNull()
    wrapper.unmount()
  })

  it('stays open in edit mode after clicking Edit', async () => {
    const wrapper = await mountEditor({ modelValue: LINKED })
    await placeCursor(wrapper)

    const edit = bubbleButton('Edit link')
    edit.focus()
    edit.click()
    await nextFrames()

    expect(document.activeElement).toBe(bubble()?.querySelector('.ttv-link-input'))
    wrapper.unmount()
  })
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/SimpleEditor.test.ts`
Expected: the first two new tests FAIL (`expected <div …> to be null`); `stays open in edit mode after clicking Edit` passes already (it guards against the fix hiding the bubble too eagerly).

- [ ] **Step 3: Implement the focus rule**

In `src/components/LinkBubbleMenu.vue`:

1. Change the vue import to:

```ts
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
```

2. Add below `const href = computed(…)`:

```ts
const bubble = useTemplateRef<{ $el: HTMLElement }>('bubble')
let unmounted = false

/**
 * Hides the bubble once focus has settled outside both menu and editor. Checked a frame later instead of from
 * `relatedTarget`, which is null when a focused button is removed (Edit → form, form → preview).
 */
const hideIfFocusLeft = () =>
  requestAnimationFrame(() => {
    const current = editor.value

    if (unmounted || !current || current.isDestroyed || bubble.value?.$el.contains(document.activeElement) || current.view.hasFocus()) {
      return
    }

    current.view.dispatch(current.state.tr.setMeta(pluginKey, 'hide'))
  })

watch(
  editor,
  (current, _, onCleanup) => {
    current?.on('blur', hideIfFocusLeft)
    onCleanup(() => current?.off('blur', hideIfFocusLeft))
  },
  { immediate: true },
)

onBeforeUnmount(() => (unmounted = true))
```

3. On the `<BubbleMenu …>` element, add a template ref and the focusout listener (both end up on the menu's root `<div>`):

```vue
    ref="bubble"
    @focusout="hideIfFocusLeft"
```

- [ ] **Step 4: Run tests and type check**

Run: `npm test && npm run typecheck`
Expected: all tests PASS, no type errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/LinkBubbleMenu.vue tests/SimpleEditor.test.ts
git commit -m "TTV-1: Hide the link bubble when focus leaves menu and editor"
```

---

### Task 5: Styles, peer dependency and docs

**Files:**
- Modify: `src/styles/style.css`, `src/styles/isolation.css`, `package.json`, `README.md`

- [ ] **Step 1: Bubble layout**

In `src/styles/style.css`, directly after the `.ttv-link-input:focus-visible { … }` rule, add:

```css
  .ttv-link-bubble {
    display: flex;
    align-items: center;
    gap: var(--ttv-toolbar-gap);
    min-width: 0;
  }

  .ttv-link-href {
    max-width: 16rem;
    padding: 0 0.5rem;
    overflow: hidden;
    color: var(--ttv-accent-fg);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
```

- [ ] **Step 2: Isolation for the href link**

In `src/styles/isolation.css`, change the first selector line from

```css
:is(.ttv-button, .ttv-shortcut, .ttv-link-input):not(#\#),
```

to

```css
:is(.ttv-button, .ttv-shortcut, .ttv-link-input, .ttv-link-href):not(#\#),
```

- [ ] **Step 3: Peer dependency**

In `package.json`, add as the first entry of `peerDependencies` (keys stay alphabetical):

```json
    "@floating-ui/dom": "^1.0.0",
```

Leave `devDependencies` alone (it already pins `@floating-ui/dom`). Do not run `npm install`; the lockfile does not change for a peer that is already installed.

- [ ] **Step 4: README**

In `README.md`, directly after the paragraph that starts with `` `NodeButton` toggles ``, add this paragraph:

```markdown
`LinkBubbleMenu` appears below a link while the cursor is in it: the URL opens the link in a new tab, Edit switches to the same form as `LinkPopover`, Remove unlinks it. `SimpleEditor` renders it whenever `link` is a toolbar item; it is not shown in a read-only editor. It needs the `@floating-ui/dom` peer and `@tiptap/extension-bubble-menu` (an optional dependency of `@tiptap/vue-3`, which npm and pnpm install by default). If you bring your own `Link` extension, configure it with `openOnClick: false` so clicking into a link does not open it.
```

In the `## Layers` table, leave the Helpers row as is (its trailing `…` covers the new helpers) and change only the Components row: insert `LinkBubbleMenu, LinkForm,` after `LinkPopover,` so it reads `` `SimpleEditor`, `MarkButton`, `NodeButton`, `LinkPopover`, `LinkBubbleMenu`, `LinkForm`, `HeadingDropdownMenu`, … ``.

- [ ] **Step 5: Full check**

Run: `npm test && npm run typecheck && npm run build`
Expected: tests PASS, no type errors, build succeeds and `dist/` contains `tiptap-vue-ui.js`, `style.css` and `isolation.css`.

- [ ] **Step 6: Manual check in the playground**

Run: `npm run dev` and open http://localhost:5173. The sample content already contains a link ("A link you can edit").

Check, and note anything off in the PR description:
1. Click into the link: the bubble appears below it with the URL, Edit and Remove.
2. Scroll the content area (`playground__content` scrolls): the bubble follows the link, and hides while the link is scrolled out of view (it must not float over the toolbar). Scroll the page too: it stays attached.
3. Edit → change the URL → Enter: link updated, bubble back to preview. Escape in the form returns to preview and to the editor.
4. Remove: link gone, bubble gone.
5. Click outside the editor, and click a toolbar button: the bubble hides (a brief hide/show when clicking a toolbar button that refocuses the editor, such as Bold, is acceptable).
6. Tab from the editor into the bubble: it stays open; Tab out of it to outside the editor: it hides.
7. Toggle "Dark color scheme", "Load Bootstrap 4.6 CSS" with and without "Load isolation.css": the bubble stays readable and the URL is not restyled by Bootstrap when isolation is on.
8. Untick `link` under "Toolbar items": no bubble anymore.
9. If available, repeat 1, 3 and 5 in Safari (buttons there do not take focus on click; the plugin gives the menu root `tabIndex=0`, which should receive it instead).

- [ ] **Step 7: Commit**

```bash
git add src/styles/style.css src/styles/isolation.css package.json README.md
git commit -m "TTV-1: Style and document the link bubble menu"
```
