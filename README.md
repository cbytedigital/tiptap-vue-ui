# tiptap-vue-ui (prototype)

A portable toolbar UI for the [Tiptap 3](https://tiptap.dev) editor in Vue 3, modelled on Tiptap's React Simple Editor. No Tailwind or design system required: headless [reka-ui](https://reka-ui.com) primitives plus plain CSS with `--ttv-*` variables inside `@layer ttv`.

```bash
npm run dev        # playground on http://localhost:5173
npm test
npm run build      # dist/ with JS, types, style.css and isolation.css
```

## Usage

```ts
import 'tiptap-vue-ui/style.css'
import 'tiptap-vue-ui/isolation.css' // only for hosts with global element CSS (e.g. Bootstrap)
```

```vue
<SimpleEditor v-model="html" color-scheme="light" :extensions="[MyExtension]" />
```

`SimpleEditor` bundles StarterKit plus `TextStyle`, `Color`, `BackgroundColor`, `FontFamily` and `TextAlign` for headings and paragraphs (skipped when you pass your own). The image button appears once you add `@tiptap/extension-image`; files go through `upload-image` (defaults to a data URL, so configure `Image` with `allowBase64: true`):

```vue
<SimpleEditor v-model="html" :extensions="[Image]" :upload-image="(file) => api.upload(file)" />
```

## Layers

| Layer | Exports | Depends on |
| --- | --- | --- |
| Helpers | `toggleMark`, `toggleBlockquote`, `setColor`, `setFontFamily`, `setTextAlign`, `insertImage`, `isHeadingActive`, `runHistory`, `formatShortcut`, … | `@tiptap/core` |
| Composables | `useMark`, `useHeading`, `useBlockquote`, `useColor`, `useFontFamily`, `useTextAlign`, `useImageUpload`, `useUndoRedo`, `useTiptapEditor` | Vue |
| Components | `SimpleEditor`, `MarkButton`, `HeadingDropdownMenu`, `BlockquoteButton`, `ColorDropdownMenu`, `FontFamilyDropdownMenu`, `TextAlignButton`, `ImageUploadButton`, `UndoRedoButton`, `TtvToolbar*` | reka-ui, @lucide/vue |
| Theme | `style.css`, `isolation.css` | nothing |

## Customising

1. **Tokens**: override `--ttv-*` variables on `.ttv-root` (and `.ttv-portal` for menus).
2. **Classes per part**: `:ui="{ root, toolbar, content }"`.
3. **Swap primitives**: `:components="{ Button: MyButton, Separator: MySeparator }"` or `provideTtvComponents()` higher up. A `Button` receives an `active` prop, forwards attributes to its root `<button>` and renders its default slot.
4. **Own buttons**: the `toolbar-end` slot plus `useTiptapEditor()` and `TtvToolbarButton` (see `playground/ClearFormattingButton.vue`); the `toolbar` slot replaces the whole toolbar.

## Cascade layers

Hosts with Tailwind 4 can place the editor between base and utilities so utility classes (prefixed or not) still win:

```css
@layer theme, base, ttv, components, utilities;
```

Unlayered host CSS always beats layered CSS. `isolation.css` resets the editor's own elements with `all: revert-layer` using an ID-level selector (`:not(#\#)`), so Bootstrap's element rules and selectors like `#app h1` fall back to the `ttv` layer.
