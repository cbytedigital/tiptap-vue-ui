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

`NodeButton` toggles `blockquote`, `codeBlock`, `bulletList` and `orderedList`, and inserts `horizontalRule` and `hardBreak`. `LinkPopover` links the selection (a bare cursor inserts the URL as linked text), edits or removes the link under the cursor, and prefixes `https://` to URLs without a scheme.

`LinkBubbleMenu` appears below a link while the cursor is in it: the URL opens the link in a new tab, Edit switches to the same form as `LinkPopover`, Remove unlinks it. `SimpleEditor` renders it whenever `link` is a toolbar item; it is not shown in a read-only editor. It needs the `@floating-ui/dom` peer and `@tiptap/extension-bubble-menu` (an optional dependency of `@tiptap/vue-3`, which npm and pnpm install by default). If you bring your own `Link` extension, configure it with `openOnClick: false` so clicking into a link does not open it.

Pick which toolbar items are visible with `toolbar-items` (default: all of `TOOLBAR_ITEMS`). Items keep their default order and grouping; empty groups and their separators disappear, and an empty list hides the toolbar:

```vue
<SimpleEditor v-model="html" :toolbar-items="['undo', 'redo', 'bold', 'italic', 'alignLeft', 'alignCenter']" />
```

Available items: `undo`, `redo`, `heading`, `bulletList`, `orderedList`, `blockquote`, `codeBlock`, `bold`, `italic`, `underline`, `strike`, `code`, `link`, `fontFamily`, `color`, `backgroundColor`, `alignLeft`, `alignCenter`, `alignRight`, `alignJustify`, `horizontalRule`, `hardBreak`, `image` (still only shown when the Image extension is loaded). Hidden items are disabled too: their bundled extension is left out (so shortcuts, input rules and existing formatting of that type disappear), and `TextAlign` only allows the visible alignments. `undo`/`redo` share one extension, and so do the two lists (`listItem`, `listKeymap`); a shared extension stays as long as one of its items is visible. Extensions you pass yourself are never removed. The list is read once when the editor is created; change it by remounting (e.g. with a `:key`).

## Layers

| Layer | Exports | Depends on |
| --- | --- | --- |
| Actions | `markAction`, `nodeAction`, `headingAction`, `alignAction`, `historyAction`, `colorAction`, `fontFamilyAction`, `linkAction`, `imageAction`, `defineAction`, plus `normalizeHref`, `getLinkRange`, `formatShortcut`, … | `@tiptap/core` |
| Composables | `useEditorAction`, `useImageUpload`, `useTiptapEditor` | Vue |
| Components | `SimpleEditor`, `MarkButton`, `NodeButton`, `LinkPopover`, `LinkBubbleMenu`, `LinkForm`, `HeadingDropdownMenu`, `ColorDropdownMenu`, `FontFamilyDropdownMenu`, `TextAlignButton`, `ImageUploadButton`, `UndoRedoButton`, `TtvToolbar*` | reka-ui, @lucide/vue |
| Theme | `style.css`, `isolation.css` | nothing |

An action (`EditorAction`) is one thing a user can do, with its rules: `isAvailable` (the extension is loaded), `canRun` (editable, available and allowed at the selection), `isActive`, `getValue`, `run`, `label` and `shortcut`. Use it directly on an editor (`markAction('bold').run(editor)`) or reactively in a control:

```ts
const { isVisible, canRun, isActive, value, label, shortcut, run } = useEditorAction(() => markAction(props.type), {
  editor, // optional: defaults to the editor provided by SimpleEditor
  hideWhenUnavailable, // optional: also hide while the action cannot run
})
```

Value actions take their value in `run`: `colorAction('color')`, `fontFamilyAction` and `linkAction` accept a string, or `null` to remove it. Define your own with `defineAction` (see `playground/ClearFormattingButton.vue`); it checks `editable` and `isAvailable` before your `can`, and only calls `run` when `canRun` holds. Unlike Tiptap's React UI there is no `useMark`, `useHeading`, …: `useEditorAction` covers all of them.

## Customising

1. **Tokens**: override `--ttv-*` variables on `.ttv-root` (and `.ttv-portal` for menus).
2. **Classes per part**: `:ui="{ root, toolbar, content }"`.
3. **Swap primitives**: `:components="{ Button: MyButton, Separator: MySeparator }"` or `provideTtvComponents()` higher up. A `Button` receives an `active` prop, forwards attributes to its root `<button>` and renders its default slot.
4. **Own buttons**: the `toolbar-end` slot plus `defineAction`, `useEditorAction` and `TtvToolbarButton` (see `playground/ClearFormattingButton.vue`); the `toolbar` slot replaces the whole toolbar.

## Cascade layers

Hosts with Tailwind 4 can place the editor between base and utilities so utility classes (prefixed or not) still win:

```css
@layer theme, base, ttv, components, utilities;
```

Unlayered host CSS always beats layered CSS. `isolation.css` resets the editor's own elements with `all: revert-layer` using an ID-level selector (`:not(#\#)`), so Bootstrap's element rules and selectors like `#app h1` fall back to the `ttv` layer.
