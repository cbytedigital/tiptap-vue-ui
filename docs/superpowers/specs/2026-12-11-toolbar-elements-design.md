# Toolbar elements: paragraph, font size, list styles, subscript and superscript

## Problem Statement

Writers miss a few common controls in the toolbar:

- The heading menu can turn a block into a heading. The only way back to a plain paragraph is to choose the active heading again, and the menu doesn't show that.
- They cannot change the size of text.
- A bullet list always uses the browser's default marker, and an ordered list always counts 1. 2. 3. Letters, Roman numerals or other bullet shapes are not on offer.
- They cannot write subscript or superscript text, such as H₂O or m².

## Solution

- The heading menu gets a **Paragraph** option at the top.
- A new `fontSize` toolbar item is a dropdown of preset sizes, like the font family dropdown.
- The `bulletList` and `orderedList` toolbar items each become **one dropdown button** that opens a menu with the **list styles** for that kind of list. Choosing the list's current style again takes the list away. (First built as split buttons, a toggle plus a chevron; changed on review to one button that always opens the menu.)
- Two new mark buttons, `subscript` and `superscript`, join the marks group.

Every item loads the extensions it needs itself, following ADR 0001.

## User Stories

1. As a writer, I want a Paragraph option in the heading menu, so that I can turn a heading back into normal text without guessing.
2. As a writer, I want the Paragraph option to show as active when my cursor is in a paragraph, so that I can see what kind of block I am in.
3. As a writer, I want the heading button to show a ¶ icon when my cursor is in a paragraph, so that the toolbar always tells me the current block type.
4. As a keyboard user, I want `Mod-Alt-0` to turn the current block into a paragraph, and to see that shortcut in the menu.
5. As a developer, I want to hide the Paragraph option with a prop, so that I can keep the menu to headings only.
6. As a writer, I want to choose a font size from a dropdown, so that I can make text larger or smaller.
7. As a writer, I want a "Default" option at the top of the font size dropdown, so that I can remove a size I set.
8. As a writer, I want the font size button to show the size at my cursor, or "Default" when none is set, so that I know the current size.
9. As a writer, I want sizes from pasted or loaded HTML that are not in the list to still show in the button (for example "13px"), so that the button never lies about the text.
10. As a developer, I want to pass my own list of sizes, in any CSS unit, so that the dropdown fits my design system.
11. As a writer, I want to toggle a bullet list or ordered list with one click on its button, as before.
12. As a writer, I want a chevron next to each list button that opens the list styles, so that I can choose the marker.
13. As a writer, I want the bullet list styles disc, circle and square.
14. As a writer, I want the ordered list styles 1. 2. 3., a. b. c., A. B. C., i. ii. iii. and I. II. III.
15. As a writer, I want the current list style marked as active in the menu, so that I can see which style my list uses.
16. As a writer, I want choosing a list style outside a list to create a list in that style, so that I don't need two steps.
17. As a writer, I want a list style to change only the list my cursor is in, so that the parent list keeps its own style.
18. As a writer, I want a nested list without its own style to use the browser's default for its level, so that nesting still looks familiar.
19. As a writer, I want switching between a bullet list and an ordered list to drop the list style, because the two kinds have no style in common.
20. As a writer, I want list styles from loaded HTML, including Word and Google Docs content, to be kept.
21. As a writer, I want subscript and superscript buttons, so that I can write formulas and units.
22. As a keyboard user, I want `Mod-,` for subscript and `Mod-.` for superscript, and to see them in the tooltips.
23. As a writer, I want turning on superscript to turn off subscript and the other way round, so that text is never both.
24. As a developer, I want `fontSize`, `subscript` and `superscript` in the default toolbar, so that they work without configuration.
25. As a developer, I want no extensions loaded for these items when they are not in the toolbar layout.
26. As a developer, I want the new actions and components exported like the existing ones, so that I can build my own controls.
27. As a developer, I want the button component override to apply to the new items and to the list dropdown buttons.

## Implementation Decisions

- **Glossary.** The terms are **Bullet list**, **Ordered list** and **List style**. "Numbered list" means the same as ordered list.
- **Paragraph:**
  - A `paragraphAction` built with `defineAction`, with label "Paragraph" and shortcut `Mod-Alt-0`. It is available when the `paragraph` node is in the schema, runs `setParagraph`, and is active when the cursor is in a paragraph.
  - `HeadingDropdownMenu` gets a `paragraph` prop (default `true`) that puts it above the heading levels, with the lucide `Pilcrow` icon.
  - The trigger shows the active heading's icon, `Pilcrow` while in a paragraph, and the generic `Heading` icon otherwise, for example in a code block.
  - The toolbar item stays `heading` with the label "Heading".
- **Font size:**
  - `fontSizeAction = textStyleAction('fontSize', 'Font size')`, extending `TextStyleAttribute` with `'fontSize'`.
  - A `FontSizeDropdownMenu` mirrors `FontFamilyDropdownMenu`, with a `sizes` prop of `TextStyleOption[]` and a "Default" item that removes the size.
  - `DEFAULT_FONT_SIZES` are 12, 14, 16, 18, 20, 24, 30 and 36 px, labelled by their number.
  - The trigger shows the label of the active size, the raw value when the size is not in the list, or "Default".
  - The `fontSize` toolbar item loads `TextStyle` and `FontSize` from `@tiptap/extension-text-style`, which is already a dependency. It sits right after `fontFamily` in the default layout.
- **List styles:**
  - The ordered list uses Tiptap's existing `type` attribute (`<ol type="a">`) with the values `1`, `a`, `A`, `i` and `I`, rendered with the matching `style="list-style-type: …"` too: CSS matches `type` case-insensitively, and Chromium drops `ol[type='a' s]`.
  - The bullet list gets a `listStyleType` attribute with the values `disc`, `circle` and `square`, rendered as `style="list-style-type: …"` on the `<ul>` and parsed back from it. The `bulletList` toolbar item loads `BulletList` extended with that attribute in place of the Starter Kit's, in the same way the table item extends its cell extensions.
  - A `listStyleAction(list)` per kind of list, built with `defineAction<string | null>`. Its value is the style of the innermost list around the cursor when that list is of this kind, or its level's default when it has none. Running it with a style:
    - in a list of that kind, sets the attribute on that innermost list;
    - outside a list, or in the other kind of list, toggles a list of that kind first and then sets the attribute.
    It is unavailable when the list node lacks the attribute, for example in a consumer's own replacement.
  - Switching kinds via the existing toggle creates a new node, so the style is dropped with no extra code.
  - `NodeButton` stays as it is. A new `ListDropdownMenu` renders one `DropdownMenuTrigger` with the list icon and a chevron through the overridable Button component, and falls back to `NodeButton` when the list lacks the attribute. The menu items show a small preview of the marker and the style name.
- **Subscript and superscript:**
  - `Mark` gains `'subscript'` and `'superscript'`, with the shortcuts `Mod-,` and `Mod-.` and the labels "Subscript" and "Superscript".
  - The toolbar items load `@tiptap/extension-subscript` and `@tiptap/extension-superscript` (3.35.1). These become regular `dependencies` following ADR 0001.
  - The two marks exclude each other. If Tiptap's extensions do not already do this, the toolbar items configure `excludes` on them.
  - They go in the marks group after `code` and before `link`.
- **Default toolbar layout:**
  - `['bold', 'italic', 'underline', 'strike', 'code', 'subscript', 'superscript', 'link']`
  - `['fontFamily', 'fontSize', 'color', 'backgroundColor']`
- **Public API:** `paragraphAction`, `fontSizeAction`, `DEFAULT_FONT_SIZES`, `listStyleAction`, `FontSizeDropdownMenu` and `ListDropdownMenu` are exported from the package entry.
- **Commits:** one per part: paragraph, font size, list styles, subscript and superscript.

## Testing Decisions

- As in the earlier specs, tests drive the editor the way a user or developer does. They assert on the `v-model` HTML and on the visible controls and their active or disabled state.
- **Main seam: mounting SimpleEditor:**
  - choosing Paragraph from the heading menu, and the trigger icon following the block;
  - choosing and resetting a font size, and the trigger label for a preset, an unknown and no size;
  - choosing each list style, inside a list, outside a list and in the other kind of list;
  - loaded `<ol type>` and `<ul style="list-style-type">` HTML being kept;
  - toggling subscript and superscript, and each turning the other off;
  - no extensions being loaded for items left out of the layout.
- **Secondary seam: Actions on a plain Editor**, for nested lists. A style must change only the innermost list.

## Out of Scope

- A free font size input or +/− stepper.
- Line height and letter spacing.
- More list styles, such as `decimal-leading-zero`, Greek letters, `none` or custom markers.
- A start number for an ordered list.
- A list style that a nested list inherits from its parent, or styles set per nesting level.
- Renaming the heading menu to "Text style" or "Block type".

## Further Notes

- `px` keeps sizes predictable on host pages with their own root font size. A consumer who wants `pt` or `rem` passes their own `sizes`.
- `<ul type>` is deprecated in HTML, so the bullet list uses inline CSS. The ordered list keeps the native attribute that Tiptap already parses, including from Word and Google Docs.
- The two new extension packages change the dependency list in the README.
