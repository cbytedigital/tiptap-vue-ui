# Tables

## Problem Statement

People writing in the editor cannot structure content as a table. Tiptap offers a table extension, but the editor has no toolbar item to insert a table and no way to change one afterwards: adding or removing rows and columns, merging cells, marking a header row or resizing columns would all mean writing code against Tiptap's commands.

A second, related problem: the image toolbar item only appears once the developer adds Tiptap's Image extension and installs its package themselves. Every other toolbar item works as soon as it is in the toolbar layout, so image is the odd one out.

## Solution

A `table` toolbar item opens a grid picker in which the user chooses the size of a new table (up to 8 × 8, with a header row). Once the cursor is inside a table, a **table bubble menu** appears at the top of that table. It offers the actions to add and delete rows and columns, merge or split cells, toggle the header row and delete the table. Columns can be resized by dragging their borders.

The table item loads the extensions it needs itself, like the other toolbar items. The image toolbar item is changed to do the same, so both work without any setup beyond putting them in the toolbar layout. Following ADR 0001, the extension packages become regular dependencies of the library.

## User Stories

1. As a writer, I want a table button in the toolbar, so that I can add a table without knowing any markup.
2. As a writer, I want to pick the number of rows and columns on a grid before inserting, so that the table has the right size straight away.
3. As a writer, I want the grid to highlight the size under my pointer, so that I can see what I am about to insert.
4. As a writer, I want a label such as "3 × 4" under the grid, so that I know the exact size without counting cells.
5. As a writer, I want to choose up to 8 rows and 8 columns in the picker, so that common tables fit without growing them afterwards.
6. As a keyboard user, I want to move through the grid with the arrow keys and insert with Enter, so that I can insert a table without a mouse.
7. As a writer, I want a new table to start with a header row, so that its columns have titles by default.
8. As a writer, I want the cursor to land in the first cell after inserting, so that I can start typing immediately.
9. As a writer, I want the table button to be disabled while my cursor is inside a table, so that I do not create a table in a table by accident.
10. As a writer, I want a table bubble menu to appear when my cursor is in a table, so that the actions for that table are right next to it.
11. As a writer, I want the table bubble menu to sit at the top of the table instead of at my cursor, so that it does not jump around as I move between cells.
12. As a writer, I want the table bubble menu to disappear when my cursor leaves the table, so that it does not get in the way of other content.
13. As a writer, I want the table bubble menu to stay open while I use it, so that clicking one of its buttons does not hide it.
14. As a writer, I want the table bubble menu to hide when focus moves outside both the editor and the menu, so that it does not float over the page while I do something else.
15. As a writer, I want to add a row above or below the current row, so that I can grow the table where I need it.
16. As a writer, I want to add a column left or right of the current column, so that I can grow the table where I need it.
17. As a writer, I want to delete the current row, so that I can remove content I no longer need.
18. As a writer, I want to delete the current column, so that I can remove content I no longer need.
19. As a writer, I want to merge the cells I selected into one, so that a cell can span several rows or columns.
20. As a writer, I want to split a merged cell again, so that I can undo a merge without undoing everything after it.
21. As a writer, I want one merge/split button that does what fits my selection and is disabled when neither applies, so that the menu stays small and never offers something that cannot work.
22. As a writer, I want to turn the header row on or off, so that I decide whether the current row holds titles.
23. As a writer, I want to delete the whole table with one action, so that I do not have to delete it row by row.
24. As a writer, I want every button in the table bubble menu to have a tooltip and an accessible name, so that icon-only buttons are still clear.
25. As a writer, I want to resize a column by dragging its border, so that the table fits its content.
26. As a writer, I want the column widths I set to stay in the saved content, so that the table looks the same when I open it again.
27. As a writer, I want Tab to move to the next cell and Tab in the last cell to add a row, so that I can fill a table quickly.
28. As a writer, I want to undo any table action, so that a mistake such as deleting a table is easy to reverse without a confirmation dialog.
29. As a writer, I want the link bubble menu and the table bubble menu to both show when my cursor is on a link in a table, so that I can use either without switching.
30. As a writer, I want selected cells to be clearly highlighted, so that I can see what a merge will cover.
31. As a writer, I want header cells to look different from body cells, so that the structure of the table is obvious.
32. As a writer, I want tables to look right in both the light and the dark color scheme, so that they match the rest of the editor.
33. As a reader of a read-only editor, I want to see tables without a table bubble menu or resize handles, so that I cannot change the content by accident.
34. As a developer, I want to add tables by putting `table` in the toolbar layout, so that I do not have to install or configure a Tiptap extension.
35. As a developer, I want the default toolbar to include `table` next to horizontal rule, hard break and image, so that tables are available without configuration.
36. As a developer, I want no table extensions loaded and no table bubble menu rendered when `table` is not in the toolbar layout, so that leaving it out also removes the table behaviour.
37. As a developer, I want to replace a table extension with my own configuration (for example, turning resizing off) by passing an extension with the same name, so that I can adjust the defaults without forking the library.
38. As a developer, I want the table actions exported like the other actions, so that I can build my own controls for them.
39. As a developer, I want the table bubble menu exported as a component, so that I can use it in my own editor layout.
40. As a developer, I want the image toolbar item to work without adding the Image extension myself, so that it behaves like every other toolbar item.
41. As a developer, I want images uploaded through the default upload (data URLs) to be accepted by the editor, so that the image button works out of the box.
42. As a developer, I want to install only this library and its existing peer dependencies, so that I do not have to install extension packages for every toolbar item.
43. As a developer, I want table styles to respect the isolation stylesheet, so that host page styles do not break the table and the table styles do not leak out.
44. As a developer, I want the button component override to apply to the table toolbar item and the table bubble menu, so that they match my own buttons.
45. As a writer, I want to give a cell a background color, so that I can make important cells stand out.
46. As a writer, I want to set the vertical alignment of a cell to top, middle or bottom, so that short content lines up with taller cells next to it.
47. As a writer, I want a cell property to apply to all selected cells at once, so that I do not have to change them one by one.
48. As a writer, I want text in a colored cell to stay readable in the dark color scheme, so that a light background does not hide it.
49. As a developer, I want cell colors and alignment in the HTML I load to be kept, so that existing content does not lose its formatting.

## Implementation Decisions

- **Dependencies (ADR 0001).** `@tiptap/extension-text-align`, `@tiptap/extension-text-style`, `@tiptap/extension-image` and the new `@tiptap/extension-table` move from peer dependencies to regular `dependencies`, as `@tiptap/starter-kit` does. `@tiptap/core`, `@tiptap/pm`, `@tiptap/vue-3`, `@tiptap/starter-kit`, `@floating-ui/dom` and `vue` stay peer dependencies. This lands as its own commit, together with the image change, before the table work.
- **Image toolbar item** loads `Image` configured with `allowBase64: true`, because the default upload produces data URLs. The SimpleEditor test that renders the image button only with the Image extension is updated to match.
- **Table toolbar item** (`table` in the toolbar item registry) loads `Table` (with `resizable: true`), `TableRow`, `TableHeader` and `TableCell` as separate extensions, not `TableKit`. The override in SimpleEditor matches on extension name, and `tableKit` would not match a consumer's own `table` extension.
- **Default toolbar layout:** `table` joins the last group, after `horizontalRule`, `hardBreak` and `image`.
- **Table actions** are Actions built with `defineAction`, one per operation, and available when the `table` node is in the schema:
  - insert table, taking a size `{ rows, cols }` and always with a header row; it cannot run while the cursor is inside a table;
  - add row before, add row after, delete row;
  - add column before, add column after, delete column;
  - merge or split cells: one Action that merges when several cells are selected, splits when the cursor is in a merged cell, and cannot run otherwise;
  - toggle header row: active while the current row is a header row;
  - delete table.
- **Table toolbar component:** a dropdown (reka-ui, like the existing dropdown menus) with an 8 × 8 grid picker and a "rows × cols" label. Pointer hover and the arrow keys set the highlighted size, and a click or Enter inserts. The button is disabled when the insert Action cannot run.
- **Table bubble menu component**, following the link bubble menu:
  - It is rendered by SimpleEditor only when the `table` toolbar item is in the toolbar layout.
  - It is anchored to the top of the table that contains the cursor, not to the selection.
  - It shows while the editor is editable, the cursor is inside a table, and focus is in the editor or in the menu. It hides otherwise, so it never shows in a read-only editor.
  - It has its own plugin key, so it can coexist with the link bubble menu.
  - Icon buttons with tooltips and accessible names, in groups: rows (above, below, delete), columns (left, right, delete), cells (merge/split, header row, cell properties), then delete table. Buttons render through the overridable Button component.
- **Cell properties:** the table toolbar item's `TableCell` and `TableHeader` get a `backgroundColor` and a `verticalAlign` attribute, written as inline `background-color` and `vertical-align` styles and parsed back from HTML. Each is an Action built on Tiptap's `setCellAttribute`, so it applies to the cell with the cursor or every selected cell; it is unavailable when the cell extensions lack the attribute (a consumer's own replacement). The "Cell properties" button in the table bubble menu opens a popover with the default background palette plus "No color", and top/middle/bottom toggles. Choices apply at once; undo reverses them. Text in a colored cell keeps the light scheme's text color, because the palette is light.
- **Styling** in the main stylesheet with the existing CSS variables: cell borders, header cell background, highlight for selected cells, the column resize handle, and the column-resize cursor. It works in both color schemes and inside the isolation stylesheet's scope.
- **Public API:** the table actions and the table bubble menu and table toolbar components are exported from the package entry, like the existing actions and components.
- **Glossary:** "Bubble menu" is the term for both the link and the table bubble menu.

## Testing Decisions

- Good tests drive the editor the way a user or a developer does and assert on what comes out: the HTML from `v-model`, the visible controls and their disabled or active state. They do not assert on internal structure, extension objects or plugin state.
- **Main seam: mounting SimpleEditor**, as the existing SimpleEditor tests do. It covers:
  - inserting a table from the grid picker, with the pointer and with the keyboard;
  - the insert button being disabled inside a table;
  - the table bubble menu showing only with the `table` item and only with the cursor in a table;
  - adding and deleting rows and columns, toggling the header row and deleting the table from the bubble menu;
  - setting and removing a cell's background color and vertical alignment from the cell properties popover, and keeping them from loaded HTML;
  - the link and table bubble menus showing together;
  - no table extensions being loaded when `table` is not in the layout;
  - the image item working without an Image extension passed in.
- **Secondary seam: Actions on a plain Editor**, as the existing action tests do. Only for what is hard to set up through the DOM: merge/split with a cell selection across several cells, on a merged cell and on a single cell (cannot run), cell properties applied to a selection across several cells, plus insert being refused inside a table.
- Toolbar extension resolution gets no separate tests. Its table and image behaviour is covered through the main seam.

## Out of Scope

- Cell borders (adjacent cells' borders clash under `border-collapse`), cell width and height (column resizing covers width), and cell padding.
- Text alignment per cell: the paragraph alignment buttons already work inside cells.
- A header column and header cell toggles.
- Nested tables.
- A confirmation before deleting a table (undo covers it).
- Table-specific actions in the toolbar beyond inserting.
- Choosing a table size beyond 8 × 8 in the picker (the table can grow afterwards).

## Further Notes

- Tab and Shift-Tab navigation between cells, and Tab adding a row in the last cell, are Tiptap's default behaviour and stay as they are.
- Column widths are stored in the HTML output through the table extension's column width attributes; a consumer who wants fixed layouts can turn resizing off through their own `Table` extension.
- Moving the extension packages to regular dependencies is a change to the install instructions in the README.
