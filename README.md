# tiptap-vue-ui (prototype)

A portable toolbar UI for the [Tiptap 3](https://tiptap.dev) editor in Vue 3, modelled on Tiptap's React Simple Editor. No Tailwind or design system required: headless [reka-ui](https://reka-ui.com) primitives plus plain CSS with `--ttv-*` variables inside `@layer ttv`.

```bash
npm run dev        # playground on http://localhost:5173
npm test
npm run build      # dist/ with JS, types, style.css and isolation.css
```

## Usage

```bash
npm install tiptap-vue-ui @tiptap/core @tiptap/pm @tiptap/vue-3 @tiptap/starter-kit @floating-ui/dom vue
```

The extension packages the toolbar items need (text align, text style, subscript, superscript, image, table, list) come with the library as regular dependencies; the editor core, ProseMirror, the Vue binding, StarterKit, Floating UI and Vue are peer dependencies, shared with your app.

```ts
import 'tiptap-vue-ui/style.css'
import 'tiptap-vue-ui/isolation.css' // only for hosts with global element CSS (e.g. Bootstrap)
```

```vue
<SimpleEditor v-model="html" color-scheme="light" :extensions="[MyExtension]" />
```

`SimpleEditor` loads StarterKit plus what its toolbar items need: `BulletList` and `OrderedList` (in place of StarterKit's, the bullet list with a `listStyleType` attribute and the ordered list writing `type="1"` too and its style inline), `TextStyle`, `Color`, `BackgroundColor`, `FontFamily`, `FontSize`, `TextAlign` for headings and paragraphs, `Subscript` and `Superscript` (which exclude each other), `Image` with `allowBase64: true`, and `Table` (resizable), `TableRow`, `TableHeader` and `TableCell`, the cells with a background color and vertical alignment. An extension you pass with the same name replaces the item's one; add `CELL_PROPERTY_ATTRIBUTES` to your own cells' attributes to keep the cell properties. Image files go through `upload-image` (defaults to a data URL; outside `SimpleEditor` use `provideImageUpload` or the button's `upload` prop):

```vue
<SimpleEditor v-model="html" :upload-image="(file) => api.upload(file)" />
```

`NodeButton` toggles `blockquote`, `codeBlock`, `bulletList` and `orderedList`, and inserts `horizontalRule` and `hardBreak`. `ListDropdownMenu` is the one button of each list: it opens the list styles (bullet list: disc, circle, square; ordered list: 1. 2. 3., a. b. c., A. B. C., i. ii. iii., I. II. III.), with the style the list shows marked, its level's default included. A style changes only the innermost list at the cursor when that is a list of this kind; outside a list or in the other kind of list it creates a list in that style. Choosing the marked style again takes the list away. Switching a list to the other kind drops its style. The bullet list keeps it as `style="list-style-type: …"` on the `<ul>`, the ordered list in its `type` attribute plus the same inline style (CSS can't tell `type="a"` from `type="A"`), so `<ol type>` and the CSS list styles from Word and Google Docs are kept; a nested list without a style keeps its level's default. With your own list extension that lacks the attribute, it is a plain toggle button. `LinkPopover` links the selection (a bare cursor inserts the URL as linked text), edits or removes the link under the cursor, and prefixes `https://` to URLs without a scheme. `TablePopover` inserts a table with a header row, sized on an 8 × 8 grid with the pointer or the arrow keys and Enter; it is disabled inside a table. Tab moves between cells, and adds a row in the last one. `TableBubbleMenu` sits at the top of the table with the cursor: it adds and deletes rows and columns, merges the selected cells or splits a merged one, turns the current row into a header row and back, and deletes the table. Its Cell properties popover (`TableCellPropertiesPopover`) sets the background color (from the palette, or any color with the color picker unless `:custom="false"`) and the vertical alignment of the current or the selected cells, written as inline styles.

`LinkBubbleMenu` appears below a link while the cursor is in it: the URL opens the link in a new tab, Edit switches to the same form as `LinkPopover`, Remove unlinks it. `SimpleEditor` renders it whenever the `link` item is in its toolbar; it is not shown in a read-only editor. It needs the `@floating-ui/dom` peer and `@tiptap/extension-bubble-menu` (an optional dependency of `@tiptap/vue-3`, which npm and pnpm install by default). If you bring your own `Link` extension, configure it with `openOnClick: false` so clicking into a link does not open it.

### Toolbar

`toolbar` sets the toolbar's layout (default: `DEFAULT_TOOLBAR`). A flat list of names picks from the default layout, keeping its order and grouping; an empty list hides the toolbar:

```vue
<SimpleEditor v-model="html" :toolbar="['undo', 'redo', 'bold', 'italic', 'alignLeft', 'alignCenter']" />
```

Groups give full control over order and grouping, and take your own items between the built-in ones: a `ToolbarItem` or a bare component.

```ts
const insertVariable: ToolbarItem = {
  name: 'insertVariable',
  component: InsertVariableButton,
  props: { variables },
  extensions: [Variable], // loaded while the item is in the layout
  isAvailable: (editor) => !!editor.schema.nodes.variable, // optional: hide the item while false
}

const toolbar: ToolbarEntry[][] = [['undo', 'redo'], ['bold', 'italic', 'link'], [insertVariable, ClearFormattingButton]]
```

Built-in items (`TOOLBAR_ITEMS`): `undo`, `redo`, `heading`, `bulletList`, `orderedList`, `blockquote`, `codeBlock`, `bold`, `italic`, `underline`, `strike`, `code`, `subscript`, `superscript`, `link`, `fontFamily`, `fontSize`, `color`, `backgroundColor`, `alignLeft`, `alignCenter`, `alignRight`, `alignJustify`, `horizontalRule`, `hardBreak`, `image`, `table`.

- **Availability**: an item is hidden while its `isAvailable` is false; a group without available items disappears with its separator.
- **Extensions follow the layout**: each item brings what it needs. StarterKit parts that no item in the layout names are left out (so shortcuts, input rules and existing formatting of that type disappear too), and so are the parts an item brings its own version of; the two lists share `listItem` and `listKeymap`, `undo`/`redo` share `undoRedo`. `TextAlign` only allows the alignments in the layout. An extension of the same name loads once, and extensions you pass in `extensions` always win.
- **Read once**: the layout is read when the editor is created; change it by remounting (e.g. with a `:key`).

`getToolbarExtensions(resolveToolbar(spec))` gives the StarterKit options and extensions for a layout, for hosts that build their own editor.

## Layers

| Layer | Exports | Depends on |
| --- | --- | --- |
| Actions | `markAction`, `nodeAction`, `headingAction`, `paragraphAction`, `alignAction`, `historyAction`, `colorAction`, `fontFamilyAction`, `fontSizeAction`, `listStyleAction`, `linkAction`, `imageAction`, `insertTableAction`, the table bubble menu's actions, `cellBackgroundColorAction`, `cellVerticalAlignAction`, `defineAction`, plus `normalizeHref`, `getLinkRange`, `formatShortcut`, … | `@tiptap/core` |
| Composables | `useEditorAction`, `useImageUpload`, `useTiptapEditor` | Vue |
| Toolbar | `TOOLBAR_ITEMS`, `DEFAULT_TOOLBAR`, `resolveToolbar`, `getToolbarExtensions` | components |
| Components | `SimpleEditor`, `MarkButton`, `NodeButton`, `ListDropdownMenu`, `LinkPopover`, `LinkBubbleMenu`, `LinkForm`, `HeadingDropdownMenu`, `ColorDropdownMenu`, `FontFamilyDropdownMenu`, `FontSizeDropdownMenu`, `TextAlignButton`, `ImageUploadButton`, `TablePopover`, `TableBubbleMenu`, `TableCellPropertiesPopover`, `UndoRedoButton`, `TtvToolbar*` | reka-ui, @lucide/vue |
| Theme | `style.css`, `isolation.css` | nothing |

An action (`EditorAction`) is one thing a user can do, with its rules: `isAvailable` (the extension is loaded), `canRun` (editable, available and allowed at the selection), `isActive`, `getValue`, `run`, `label` and `shortcut`. Use it directly on an editor (`markAction('bold').run(editor)`) or reactively in a control:

```ts
const { isVisible, canRun, isActive, value, label, shortcut, run } = useEditorAction(() => markAction(props.type), {
  editor, // optional: defaults to the editor provided by SimpleEditor
  hideWhenUnavailable, // optional: also hide while the action cannot run
})
```

Value actions take their value in `run`: `colorAction('color')`, `fontFamilyAction`, `fontSizeAction`, `listStyleAction('bulletList' | 'orderedList')`, `linkAction` and `cellBackgroundColorAction` accept a string, or `null` to remove it. Define your own with `defineAction` (see `playground/ClearFormattingButton.vue`); it checks `editable` and `isAvailable` before your `can`, and only calls `run` when `canRun` holds. Unlike Tiptap's React UI there is no `useMark`, `useHeading`, …: `useEditorAction` covers all of them.

## Customising

1. **Tokens**: override `--ttv-*` variables on `.ttv-root` (and `.ttv-portal` for menus).
2. **Classes per part**: `:ui="{ root, toolbar, content }"`.
3. **Swap primitives**: `:components="{ Button: MyButton, Separator: MySeparator }"` or `provideTtvComponents()` higher up. A `Button` receives an `active` prop, forwards attributes to its root `<button>` and renders its default slot.
4. **Own buttons**: build them with `defineAction`, `useEditorAction` and `TtvToolbarButton` (see `playground/ClearFormattingButton.vue`) and place them in the `toolbar` layout, or after it with the `toolbar-end` slot; the `toolbar` slot replaces the whole toolbar.

## Cascade layers

Hosts with Tailwind 4 can place the editor between base and utilities so utility classes (prefixed or not) still win:

```css
@layer theme, base, ttv, components, utilities;
```

Unlayered host CSS always beats layered CSS. `isolation.css` resets the editor's own elements with `all: revert-layer` using an ID-level selector (`:not(#\#)`), so Bootstrap's element rules and selectors like `#app h1` fall back to the `ttv` layer.
