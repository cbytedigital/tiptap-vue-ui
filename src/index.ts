export * from './context'
export { defineAction, type EditorAction, type EditorActionDefinition } from './core/action'
export { colorAction, DEFAULT_COLORS, type ColorOption, type ColorType } from './core/colors'
export { DEFAULT_FONT_FAMILIES, fontFamilyAction, type FontFamilyOption } from './core/fontFamily'
export { DEFAULT_FONT_SIZES, fontSizeAction } from './core/fontSize'
export { getEditorHTML, indentHTML, prepareHTML } from './core/html'
export { headingAction, paragraphAction, type HeadingLevel } from './core/headings'
export { historyAction, type HistoryStep } from './core/history'
export {
  getSelectedImage,
  imageAction,
  imageAltAction,
  readFileAsDataUrl,
  removeImageAction,
  shouldShowImageBubble,
  type ImageErrorHandler,
  type ImageSource,
  type ImageUpload,
} from './core/image'
export { DISCARD_PENDING_IMAGES, hasPendingImages, ImageDrop, type ImageDropOptions } from './core/imageDrop'
export { getLinkRange, linkAction, normalizeHref, shouldShowLinkBubble } from './core/link'
export { LIST_STYLES, listStyleAction, type ListName, type ListStyleOption } from './core/lists'
export { markAction, type Mark } from './core/marks'
export { nodeAction, type NodeName } from './core/nodes'
export { formatShortcut } from './core/shortcuts'
export {
  addColumnAfterAction,
  addColumnBeforeAction,
  addRowAfterAction,
  addRowBeforeAction,
  CELL_PROPERTY_ATTRIBUTES,
  cellBackgroundColorAction,
  cellVerticalAlignAction,
  deleteColumnAction,
  deleteRowAction,
  deleteTableAction,
  findTable,
  insertTableAction,
  mergeOrSplitCellsAction,
  shouldShowTableBubble,
  TABLE_HTML_ATTRIBUTES,
  toggleHeaderRowAction,
  type CellVerticalAlign,
  type TableSize,
} from './core/table'
export { alignAction, type TextAlignment } from './core/textAlign'
export type { TextStyleAttribute, TextStyleOption } from './core/textStyle'
export * from './composables/useEditorAction'
export * from './composables/useImageUpload'
export * from './toolbar'
export { useTtvComponents } from './components/registry'
export { default as ColorDropdownMenu } from './components/ColorDropdownMenu.vue'
export { default as FontFamilyDropdownMenu } from './components/FontFamilyDropdownMenu.vue'
export { default as FontSizeDropdownMenu } from './components/FontSizeDropdownMenu.vue'
export { default as HeadingDropdownMenu } from './components/HeadingDropdownMenu.vue'
export { default as ImageBubbleMenu } from './components/ImageBubbleMenu.vue'
export { default as ImageUploadButton } from './components/ImageUploadButton.vue'
export { default as LinkBubbleMenu } from './components/LinkBubbleMenu.vue'
export { default as LinkForm } from './components/LinkForm.vue'
export { default as LinkPopover } from './components/LinkPopover.vue'
export { default as ListDropdownMenu } from './components/ListDropdownMenu.vue'
export { default as MarkButton } from './components/MarkButton.vue'
export { default as NodeButton } from './components/NodeButton.vue'
export { default as RichTextEditor } from './components/RichTextEditor.vue'
export { default as SourceButton } from './components/SourceButton.vue'
export { default as TableBubbleMenu } from './components/TableBubbleMenu.vue'
export { default as TableCellPropertiesPopover } from './components/TableCellPropertiesPopover.vue'
export { default as TablePopover } from './components/TablePopover.vue'
export { default as TextAlignButton } from './components/TextAlignButton.vue'
export { default as TtvButton } from './components/TtvButton.vue'
export { default as TtvSeparator } from './components/TtvSeparator.vue'
export { default as TtvToolbar } from './components/TtvToolbar.vue'
export { default as TtvToolbarButton } from './components/TtvToolbarButton.vue'
export { default as TtvToolbarGroup } from './components/TtvToolbarGroup.vue'
export { default as TtvToolbarSeparator } from './components/TtvToolbarSeparator.vue'
export { default as UndoRedoButton } from './components/UndoRedoButton.vue'
