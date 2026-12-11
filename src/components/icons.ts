import { createLucideIcon } from '@lucide/vue'

// Lucide has no icons for deleting a row or a column: its add-row-below and add-column-right icons, with a cross for the plus.
const deleteIcon = (name: string, frame: string, divider: string, cross: [string, string]) =>
  createLucideIcon({ name, size: 24, node: [frame, divider, ...cross].map((d, i) => ['path', { d, key: `${name}-${i}` }]) })

export const Rows2X = deleteIcon('rows-2-x', 'M18.464 21H19a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h.535', 'M21 12H3', [
  'm9 16 6 6',
  'm15 16-6 6',
])

export const Columns2X = deleteIcon('columns-2-x', 'M21 5.536V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-.535', 'M12 3v18', [
  'm16 9 6 6',
  'm22 9-6 6',
])
