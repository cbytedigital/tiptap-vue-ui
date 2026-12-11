# Link bubble menu

A floating menu that appears when the cursor is inside a link, so the link can be opened, edited or removed in place (Google Docs style). It complements the toolbar's `LinkPopover`; it does not replace it.

## Behaviour

- **Shown when** the editor is editable and has focus, the selection (empty or not) lies within a single link, and the `link` mark is in the schema. It also stays shown while focus is inside the menu itself (the edit input, a button), because the editor has blurred by then and outside transactions (e.g. a `v-model` `setContent`) would otherwise re-run the check and hide it.
- **Hidden when** focus ends up outside both the menu and the editor (including a toolbar control), or the selection leaves the link.
- **Not shown in a read-only editor.** A non-editable ProseMirror view cannot take focus, so there is nothing to anchor the show/hide rules to.
- **Preview mode** (default): the href, truncated with an ellipsis and rendered as `<a href target="_blank" rel="noopener noreferrer">` (this is the open action), followed by buttons Edit (`aria-label="Edit link"`) and Remove (`aria-label="Remove link"`).
- **Edit mode**: the shared `LinkForm` with the current href prefilled and its input focused.
  - Apply: when `setLink` succeeds, focus returns to the editor first, then the menu switches to preview. When it returns `false` (e.g. `javascript:` URLs), the menu stays in edit mode with the value intact.
  - Remove: unlinks, focus returns to the editor; the bubble hides because the cursor is no longer in a link.
  - Escape: focus returns to the editor first, then the menu switches to preview.
- **Reset to preview** whenever the menu hides or the cursor moves into a different link (a different link range start, so two adjacent links with the same href count as different).
- Apply and Remove operate on the whole link around the cursor, through the existing `setLink` helper (`extendMarkRange('link')`).

## Units

### `core/link.ts`

- `getLinkRange(editor: Editor): { from: number; to: number } | undefined`: the range of the link mark around the selection's `from` (via `getMarkRange` from `@tiptap/core`), or `undefined` when `editor.isActive('link')` is false or the selection's `to` falls outside that range (a selection across two links, or a link plus plain text). The `isActive` check matters: `getMarkRange` also matches a cursor right before a link (it looks at the node after the cursor), where `setLink` would insert a new link instead of editing it.
- `shouldShowLinkBubble(editor: Editor): boolean`: `editor.isEditable && isLinkInSchema(editor) && editor.view.hasFocus() && !!getLinkRange(editor)`. Reads `document.activeElement` through `hasFocus()`, so tests need a mounted, focused editor.

Both are exported automatically through the existing `export * from './core/link'`.

### `components/LinkForm.vue` (extracted from `LinkPopover`)

The URL form both menus share: a text input (`class="ttv-link-input"`, `inputmode="url"`, `aria-label="URL"`) plus Apply (`"Apply link"`), Open (`"Open link"`) and Remove (`"Remove link"`) buttons rendered through `useTtvComponents().Button`.

- Props: `href?: string` (initial value), `placeholder?: string` (default `'Paste a link…'`), `autofocus?: boolean`.
- Emits: `apply(href: string | null)` (`null` = remove), `cancel` (Escape).
- Open opens the `href` prop in a new tab (`noopener,noreferrer`). Open and Remove are disabled when `href` is empty; Apply when the input is blank.
- No editor access: it only collects input. The parent calls `useLink().setLink` with the emitted value.

`LinkPopover` keeps its public props and behaviour and renders `LinkForm` inside its `PopoverContent`.

### `components/LinkBubbleMenu.vue`

- Wraps `BubbleMenu` from `@tiptap/vue-3/menus` with:
  - `pluginKey`: a per-instance `new PluginKey('ttvLinkBubble')` (also used to dispatch `tr.setMeta(key, 'hide')`). Supported: one `LinkBubbleMenu` per editor (Tiptap's `unregisterPlugin` matches keys by prefix);
  - `shouldShow: ({ editor, element }) => element.contains(document.activeElement) || shouldShowLinkBubble(editor)`;
  - `appendTo: () => editor.view.dom.closest('.ttv-root') ?? editor.view.dom.parentElement` (resolved lazily), so inside `SimpleEditor` the menu sits in `.ttv-root` (inheriting `--ttv-*` tokens and `data-color-scheme`) but outside `.ttv-content` (no content typography, isolation resets or `ui.content` classes leak in);
  - `options: { placement: 'bottom-start', offset: 6, hide, scrollTarget, onHide: () => (editing = false) }`. `scrollTarget` is the editor's content container (`view.dom.parentElement`, read lazily when the plugin registers): the bubble sits outside that scroll container, so it must re-position when it scrolls. `hide` (with that container as `boundary`, also read lazily) hides the bubble while the link is scrolled out of the container, so it never floats over the sticky toolbar.
- One focus rule, `hideIfFocusLeft`, runs on the menu root's `focusout` and on the editor's `blur` event. It waits one `requestAnimationFrame`, then dispatches the `hide` meta unless `element.contains(document.activeElement)` or `view.hasFocus()`; it does nothing when the editor is destroyed or the component has unmounted by then. Deciding after the focus change (instead of from `relatedTarget`) avoids false hides when a focused button is removed from the DOM (Edit → form, form → preview), where browsers report `relatedTarget = null`. The editor `blur` listener is needed because `appendTo` puts the menu next to the toolbar, and the plugin's own blur check skips hiding for anything inside the menu's parent.
- Props: `editor?: Editor` (falls back to the injected editor via `useLink`).
- Uses `useLink()` for `activeLink`, `setLink` and the editor, `getLinkRange` for the reset key, and `useTtvComponents()` for buttons, so a custom `Button` applies here too.
- Renders nothing when there is no editor or `link` is not in the schema.
- Root element classes: `ttv-menu ttv-link-bubble`.

### `SimpleEditor.vue`

Renders `<LinkBubbleMenu />` after `EditorContent` when `toolbarItems` includes `'link'`, the same rule that decides the link button and the bundled `Link` extension. No new prop.

## Package changes

- Export `LinkBubbleMenu` and `LinkForm` from `src/index.ts`.
- Add `@floating-ui/dom` (`^1.0.0`) to `peerDependencies`; `@tiptap/vue-3/menus` requires it (it is already a peer of `@tiptap/vue-3`).
- `style.css`: `.ttv-link-bubble` layout (a row with the href link and buttons; the href gets a `max-width` and `text-overflow: ellipsis`), inside `@layer ttv`. `isolation.css`: cover the bubble's elements (it lives outside `.ttv-content`, so it needs its own selector).
- README: document `LinkBubbleMenu` next to `LinkPopover` and that it follows the `link` toolbar item. Note that it needs `@floating-ui/dom` and `@tiptap/extension-bubble-menu` (an optional dependency of `@tiptap/vue-3`, installed by npm and pnpm by default), and that hosts using their own `Link` extension should set `openOnClick: false`.

## Testing

- `tests/marks.test.ts`, in the existing `link helpers` block. These tests mount the editor on an element attached to `document` and call `commands.focus()`:
  - `getLinkRange`: cursor in a link → its range; cursor outside → `undefined`; cursor right before a link (left edge) → `undefined`; selection across two links → `undefined`.
  - `shouldShowLinkBubble`: cursor in a focused link → true; editor not focused → false; not editable → false; editor without the link extension → false.
- `tests/SimpleEditor.test.ts` (component). Place the cursor in a link, call `commands.focus()` and wait for plugin registration (`nextTick`) and frames:
  - The bubble renders the href link plus Edit and Remove, inside `.ttv-root` but outside `.ttv-content`.
  - Without `'link'` in `toolbarItems`, no bubble is rendered.
  - Edit shows the form with the href prefilled; submitting a new URL updates the link and returns to preview.
  - Submitting `javascript:alert(1)` keeps the form open and the link unchanged.
  - Remove unlinks the whole link.
  - Focus moving from the menu to an element outside the editor hides the bubble.
  - Focus moving from the editor to a toolbar button hides the bubble.
  - Clicking Edit keeps the bubble open (in edit mode).
- The existing `links the selection from the link popover` test keeps passing after the `LinkForm` extraction (it targets `.ttv-link-input`, which `LinkForm` keeps).
- Floating-ui positioning cannot be measured in jsdom; check placement, scrolling, keyboard (Tab from the editor into the menu) and dark mode by hand in the playground.

## Out of scope

Showing the bubble on hover, link previews (title, favicon), a read-only bubble, and translations (labels stay English).
