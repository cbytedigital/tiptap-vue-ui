# Tiptap Vue UI

Editor controls for Tiptap 3 in Vue 3: the toolbar, its menus and the bubble menus around the editor content.

## Language

**Action**:
Something a user can do to the editor content, such as making text bold or linking it, together with the rules for when it is available, allowed and active.
_Avoid_: command (that is Tiptap's own lower-level concept), handler, control

**Toolbar item**:
A button or menu in the toolbar, together with the editor extensions it needs to work.
_Avoid_: toolbar button (an item can also be a menu), toolbar element

**Bubble menu**:
A menu that floats over the editor content and belongs to one piece of it, such as a link or a table; it offers the actions for that piece.
_Avoid_: popover (that opens from a button, in the toolbar or in a bubble menu), context menu

**Toolbar layout**:
The toolbar's toolbar items in their groups and order; it decides which extensions the editor loads.
_Avoid_: toolbar config, toolbar items (for the whole set)

**Bullet list**:
A list whose items are marked with a symbol rather than a number.
_Avoid_: unordered list, opsomming

**Ordered list**:
A list whose items are numbered, with digits, letters or Roman numerals.
_Avoid_: numbered list, nummer list (the same thing, not a second kind of list)

**List style**:
The marker a bullet list or ordered list uses for its items, such as a circle or lowercase letters; it belongs to one list, not to the editor.
_Avoid_: list type (Tiptap's node types are something else)
