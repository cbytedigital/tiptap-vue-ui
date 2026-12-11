# Toolbar items bring their own extensions as regular dependencies

A toolbar item loads the Tiptap extensions it needs itself, so putting an item in the toolbar layout is all it takes to make it work. Because those imports are static, an optional peer dependency would break the bundle for anyone who has not installed it. We therefore ship the extension packages (`@tiptap/extension-text-align`, `-text-style`, `-image`, `-table`, `-list`, `-subscript`, `-superscript`) as regular `dependencies`, as `@tiptap/starter-kit` does. `@tiptap/core`, `@tiptap/pm`, `@tiptap/vue-3`, `@tiptap/starter-kit` and `vue` stay peer dependencies, so everything shares the consumer's single editor core.

## Considered Options

- **Required peer dependencies**: consumers would have to install every extension package themselves, even for items they never use.
- **Optional peers behind separate entry points** (`tiptap-vue-ui/table`): best for bundle size, but item names such as `'table'` in a toolbar spec would no longer work on their own.

## Consequences

- The bundle includes extension code for items that are not in the toolbar layout, apart from what tree-shaking removes.
- A consumer can still swap an extension for their own configuration by passing one with the same name in `extensions`.
