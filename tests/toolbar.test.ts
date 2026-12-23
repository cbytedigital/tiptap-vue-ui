import { Extension } from '@tiptap/core'
import { describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { DEFAULT_TOOLBAR, getToolbarExtensions, resolveToolbar, TOOLBAR_ITEMS, type ToolbarItem } from '../src/toolbar'

const Own = defineComponent({ render: () => null })

describe('resolveToolbar', () => {
  it('picks a flat list of names from the default layout, keeping its order and grouping', () => {
    expect(resolveToolbar(['italic', 'bold', 'alignCenter'])).toEqual([
      [TOOLBAR_ITEMS.bold, TOOLBAR_ITEMS.italic],
      [TOOLBAR_ITEMS.alignCenter],
    ])
    expect(resolveToolbar([])).toEqual([])
  })

  it('adds the source item only when it is named, in a group of its own for a flat list', () => {
    expect(resolveToolbar(['source', 'bold'])).toEqual([[TOOLBAR_ITEMS.bold], [TOOLBAR_ITEMS.source]])
    expect(resolveToolbar([['source', 'bold']])).toEqual([[TOOLBAR_ITEMS.source, TOOLBAR_ITEMS.bold]])
    expect(resolveToolbar(DEFAULT_TOOLBAR).flat()).not.toContain(TOOLBAR_ITEMS.source)
  })

  it('keeps groups as given, with own items and bare components', () => {
    const shout: ToolbarItem = { name: 'shout', component: Own }

    expect(resolveToolbar([['italic', shout], [], [Own]])).toEqual([[TOOLBAR_ITEMS.italic, shout], [{ component: Own }]])
  })
})

describe('getToolbarExtensions', () => {
  const names = (extensions: { name: string }[]) => extensions.map(({ name }) => name)

  it('leaves out the StarterKit parts no item names', () => {
    const { starterKit } = getToolbarExtensions(resolveToolbar(['bold', 'bulletList']))

    expect(starterKit).toMatchObject({ italic: false, undoRedo: false, orderedList: false, link: false })
    expect(Object.keys(starterKit)).not.toContain('bold')
    expect(Object.keys(starterKit)).not.toContain('listItem')
  })

  it('replaces a StarterKit part with the version an item brings', () => {
    const { starterKit, extensions } = getToolbarExtensions(resolveToolbar(['orderedList']))

    expect(starterKit).toMatchObject({ orderedList: false, bulletList: false })
    expect(Object.keys(starterKit)).not.toContain('listItem')
    expect(names(extensions)).toEqual(['orderedList'])
    expect(names(getToolbarExtensions(resolveToolbar(['bulletList', 'orderedList'])).extensions)).toEqual(['bulletList', 'orderedList'])
  })

  it('loads each extension once, the first of a name winning', () => {
    const { extensions } = getToolbarExtensions(resolveToolbar(['color', 'fontFamily', 'backgroundColor']))

    expect(names(extensions)).toEqual(['textStyle', 'fontFamily', 'color', 'ttvTextColorDecorations', 'backgroundColor'])
  })

  it('configures TextAlign for the alignments in the layout', () => {
    const { extensions } = getToolbarExtensions(resolveToolbar(['alignLeft', 'alignRight']))

    expect(names(extensions)).toEqual(['textAlign'])
    expect(extensions[0]!.options.alignments).toEqual(['left', 'right'])
  })

  it("loads an own item's extensions", () => {
    const Shout = Extension.create({ name: 'shout' })
    const { extensions } = getToolbarExtensions([[{ component: Own, extensions: [Shout] }]])

    expect(extensions).toEqual([Shout])
  })
})
