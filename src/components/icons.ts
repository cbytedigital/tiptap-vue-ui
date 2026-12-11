import { createLucideIcon } from '@lucide/vue'

// Lucide has no icons for deleting a row or a column: a table split in two, with a cross in the second half.
const deleteIcon = (name: string, divider: string, cross: [string, string]) =>
  createLucideIcon({
    name,
    size: 24,
    node: [
      ['rect', { x: '3', y: '3', width: '18', height: '18', rx: '2', key: 'frame' }],
      ['path', { d: divider, key: 'divider' }],
      ...cross.map((d, i): [string, Record<string, string>] => ['path', { d, key: `cross-${i}` }]),
    ],
  })

export const Rows2X = deleteIcon('rows-2-x', 'M3 12h18', ['m10 14.5 4 4', 'm14 14.5-4 4'])
export const Columns2X = deleteIcon('columns-2-x', 'M12 3v18', ['m14.5 10 4 4', 'm18.5 10-4 4'])
