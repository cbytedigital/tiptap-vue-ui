# @cbytedigital/tiptap-vue-ui
[![Vue version](https://img.shields.io/npm/dependency-version/@cbytedigital/tiptap-vue-ui/peer/vue.svg)](https://www.npmjs.com/package/@cbytedigital/tiptap-vue-ui)
[![Latest version on npm](https://img.shields.io/npm/v/@cbytedigital/tiptap-vue-ui.svg)](https://www.npmjs.com/package/@cbytedigital/tiptap-vue-ui)
[![Software License](https://img.shields.io/npm/l/@cbytedigital/tiptap-vue-ui.svg)](LICENSE)
[![Total Downloads](https://img.shields.io/npm/dt/@cbytedigital/tiptap-vue-ui.svg)](https://www.npmjs.com/package/@cbytedigital/tiptap-vue-ui)

A toolbar for the [Tiptap 3](https://tiptap.dev) editor in Vue 3. One component, `RichTextEditor`, gives you a text editor with a toolbar. The package needs no Tailwind and no design system. It uses [reka-ui](https://reka-ui.com) and plain CSS, which you adjust with CSS variables.

## Features

- `<RichTextEditor v-model="html" />` gives you an editor with a toolbar.
- Text formatting: bold, italic, underline, strikethrough, code, subscript, and superscript.
- Headings, font family, font size, text color, background color, and alignment.
- Bulleted and numbered lists, with the styles •, ◦, ▪, 1., a., A., i., and I.
- Links that you insert, edit, and remove through a popover and a floating menu.
- Images that you pick, drop, or paste, with upload to your own server. Without an upload function, the editor stores images as data URLs.
- Images that you resize by dragging a corner, with alt text that you edit in a floating menu.
- Tables that you insert from a grid, with controls to add and remove rows and columns, merge cells, and set cell colors.
- An optional view to read and edit the HTML source.
- A toolbar that you compose yourself, including your own buttons.
- A light theme and a dark theme.
- Full keyboard control.
- Styles in their own CSS layer, with an optional isolation layer against global CSS such as Bootstrap.

## Installation

You need:

- Node.js 20.19 or later, with npm
- A Vue 3.5 project, for example one built with Vite

Install the editor in two steps:

1. Install the package and its peer dependencies. Peer dependencies are the packages that your app provides and shares with the editor.

   ```bash
   npm install @cbytedigital/tiptap-vue-ui @tiptap/core @tiptap/pm @tiptap/vue-3 @tiptap/starter-kit @floating-ui/dom vue
   ```

   npm also installs the Tiptap extensions that the toolbar uses, such as the ones for tables, images, and lists.

2. Import the styles once, for example in `main.ts`:

   ```ts
   import '@cbytedigital/tiptap-vue-ui/style.css'
   // Only needed if your app has global element CSS, such as Bootstrap:
   import '@cbytedigital/tiptap-vue-ui/isolation.css'
   ```

## Quick start

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { RichTextEditor } from '@cbytedigital/tiptap-vue-ui'
import '@cbytedigital/tiptap-vue-ui/style.css'

const html = ref('<p>Hello world!</p>')
</script>

<template>
  <RichTextEditor v-model="html" label="Description" />
</template>
```

`html` always holds the current content as an HTML string. Saved HTML loads back unchanged, whitespace included.

## Usage

### Customize the toolbar

To show only some buttons, pass a list of names. The order and the groups come from `DEFAULT_TOOLBAR`. An empty list hides the toolbar.

```vue
<RichTextEditor v-model="html" :toolbar="['undo', 'redo', 'bold', 'italic', 'link']" />
```

The toolbar accepts these names: `undo`, `redo`, `heading`, `bulletList`, `orderedList`, `blockquote`, `codeBlock`, `bold`, `italic`, `underline`, `strike`, `code`, `subscript`, `superscript`, `link`, `fontFamily`, `fontSize`, `color`, `backgroundColor`, `alignLeft`, `alignCenter`, `alignRight`, `alignJustify`, `horizontalRule`, `hardBreak`, `image`, `table`, and `source`. Only `source` is not in the default toolbar.

To set the groups yourself, pass a list of groups. A group can also hold your own buttons:

```ts
import type { ToolbarEntry, ToolbarItem } from '@cbytedigital/tiptap-vue-ui'

const insertVariable: ToolbarItem = {
  name: 'insertVariable',
  component: InsertVariableButton,
  props: { variables },
  extensions: [Variable], // loaded only when the button is in the toolbar
  isAvailable: (editor) => !!editor.schema.nodes.variable, // optional
}

const toolbar: ToolbarEntry[][] = [['undo', 'redo'], ['bold', 'italic', 'link'], [insertVariable]]
```

Two rules apply to every toolbar:

- Each button loads the extensions it needs. When you leave out a button, its formatting and its keyboard shortcuts go away too.
- The editor reads `toolbar` once, when it is created. To change the toolbar later, give the editor a new `:key`.

### Upload images

Without `upload-image`, the editor stores images as data URLs in the HTML. To upload images to your own server, pass an upload function:

```vue
<RichTextEditor v-model="html" :upload-image="(file) => api.upload(file)" />
```

The function receives a `File` and returns a Promise that resolves to the URL. The editor rejects files that are not images.

Users can also drop image files onto the editor, or paste an image such as a screenshot. This uses the same function and comes with the `image` toolbar item. A placeholder marks the position during the upload. It is never part of the HTML. If the clipboard also holds HTML, as with text from Word or Excel, the editor pastes the HTML instead of the picture.

To tell the user that an image failed, listen for `image-error`. It fires for the image button, drop, and paste:

```vue
<RichTextEditor v-model="html" :upload-image="upload" @image-error="(error, file) => notify(`${file.name} failed`)" />
```

Pass an upload function if users add large or many images: data URLs make the HTML very large.

### Resize images and edit alt text

Select an image to resize it, edit its alt text, or remove it:

- Drag a corner to resize the image. The proportions stay the same, and the image never becomes wider than the text around it. Press Escape while you drag to cancel.
- The editor saves the size as the `width` and `height` attributes, which e-mail clients also understand. An image that you do not resize keeps its attributes, including a `width` such as `100%`.
- The alt text starts as the file name. If you clear it, the editor saves `alt=""`, and screen readers skip the image.

### Edit the HTML source

Add `source` to the toolbar to give users a button that switches to the HTML source:

```vue
<script setup lang="ts">
import { DEFAULT_TOOLBAR } from '@cbytedigital/tiptap-vue-ui'

const toolbar = [...DEFAULT_TOOLBAR, ['source' as const]]
</script>

<template>
  <RichTextEditor v-model="html" :toolbar="toolbar" />
</template>
```

- The source is indented to make it readable. The indentation does not end up in `v-model`.
- A change reaches `v-model` when the user leaves the field or switches back. If your app saves with a keyboard shortcut while the field has focus, it does not get the latest change.
- The editor removes what it does not know, the same as when it loads HTML. Examples are `<script>`, unknown elements, and `style` or `class` on paragraphs, headings, and lists. The user sees the result when they open the source again.
- This is not a security filter. Always sanitize the HTML on your server.

### HTML from e-mails and other editors

The editor also loads HTML that it did not create, such as the body of an e-mail template. It handles that HTML as follows:

- Tables keep their HTML attributes. On the table, these are `style`, `class`, `width`, `border`, `cellpadding`, `cellspacing`, `bgcolor`, `align`, and `role`. On rows, these are `style` and `class`. On cells, these are `style`, `class`, `width`, `height`, `bgcolor`, and `valign`.
- When you drag a column border, the cells get the new width as `width`.
- The editor saves a cell that holds one plain paragraph as `<td>text</td>`, the same as CKEditor does.
- The editor ignores the formatting of the source: indentation, line breaks between tags, and comments. A space or `&nbsp;` in the text stays, and so does everything inside `<pre>`.

The editor still drops `style` and `class` on paragraphs, headings, and lists.

### Add your own extensions

Add Tiptap extensions through `extensions`. An extension with the same name as a built-in extension replaces the built-in one.

```vue
<RichTextEditor v-model="html" :extensions="[MyExtension]" />
```

If you pass your own `Link` extension, set `openOnClick: false`. Otherwise a click on a link in the text opens it.

If you pass your own `Image` extension, the menu for alt text still works, but the built-in resizing goes away.

### Build your own buttons

An action is one operation in the editor, such as "make bold". You run an action directly, or reactively in a component:

```ts
import { markAction, useEditorAction } from '@cbytedigital/tiptap-vue-ui'

markAction('bold').run(editor) // direct

const { isVisible, canRun, isActive, run } = useEditorAction(() => markAction('bold')) // reactive
```

Create your own action with `defineAction` and a button with `TtvToolbarButton`. [`playground/ClearFormattingButton.vue`](playground/ClearFormattingButton.vue) is a complete example. Put the button in `toolbar`, or at the end of the toolbar with the `toolbar-end` slot.

If you build your own editor, you can also import the separate components, such as `MarkButton`, `LinkPopover`, and `TablePopover`. `getToolbarExtensions(resolveToolbar(spec))` then returns the extensions that your toolbar needs.

### Change the appearance

You can change the appearance at three levels:

- Override the `--ttv-*` CSS variables on `.ttv-root`. Menus and popovers render outside the editor, so set the variables on `.ttv-portal` too.
- Pass CSS classes per part: `:ui="{ root: '…', toolbar: '…', content: '…' }"`.
- Replace the base components: `:components="{ Button: MyButton, Separator: MySeparator }"`.

If you use Tailwind 4, put the `ttv` layer between `base` and `utilities`. Utility classes then win over the editor styles:

```css
@layer theme, base, ttv, components, utilities;
```

## Demo

To try the editor yourself, start the playground:

```bash
npm install
npm run dev   # opens the playground at http://localhost:5173
```

## Configuration

`RichTextEditor` has these props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `v-model` | `string` | `''` | The content as HTML. |
| `toolbar` | `ToolbarSpec` | `DEFAULT_TOOLBAR` | The toolbar buttons and their groups. |
| `extensions` | `AnyExtension[]` | `[]` | Extra or replacement Tiptap extensions. |
| `editable` | `boolean` | `true` | Whether the user can edit the text. |
| `color-scheme` | `'light' \| 'dark'` | `'light'` | The light or dark theme. |
| `label` | `string` | `'Rich text editor'` | The name of the text field for screen readers. |
| `upload-image` | `(file: File) => Promise<string>` | data URL | Uploads an image and returns its URL. |
| `ui` | `{ root?, toolbar?, content? }` | none | Extra CSS classes per part. |
| `components` | `Partial<TtvComponents>` | built-in | Replaces base components such as `Button` and `Separator`. |

`RichTextEditor` emits `image-error` with `(error: unknown, file: File)` when an image is rejected or its upload fails.

`RichTextEditor` has two slots. Both receive `editor`.

- `toolbar` replaces the whole toolbar.
- `toolbar-end` adds content at the end of the toolbar.

## Contributing

To contribute, open an issue or a pull request. Run the checks first:

```bash
npm test
npm run typecheck
npm run build
```

The glossary is in [`GLOSSARY.md`](GLOSSARY.md).

## Reviewware

This package is completely free to use. If it makes it to your production environment, we'd love it if you left us a Google review! ⭐

You can find us here: [Google review CBYTE](https://g.page/r/CYy5Ay3iwGdZEAE/review)

## License

The MIT License (MIT). Please see [License File](LICENSE) for more information.
