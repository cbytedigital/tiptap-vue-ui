import { BackgroundColor, Color, TextStyle } from '@tiptap/extension-text-style'
import StarterKit from '@tiptap/starter-kit'
import { Editor } from '@tiptap/vue-3'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { useEditorAction } from '../src/composables/useEditorAction'
import { provideTiptapEditor } from '../src/context'
import { colorAction } from '../src/core/colors'
import { markAction, type Mark } from '../src/core/marks'
import { nodeAction } from '../src/core/nodes'
import { formatShortcut } from '../src/core/shortcuts'

// `@tiptap/vue-3`'s Editor makes its state reactive, debounced to the next frame.
const nextFrames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

let editor: Editor | undefined

const createEditor = (extensions = [StarterKit, TextStyle, Color, BackgroundColor]) => {
  editor = new Editor({ extensions, content: '<p>Hello world</p>' })
  editor.commands.selectAll()

  return editor
}

/** Runs `fn` in a control's setup, below a parent that provides `provided` as the editor. */
const withSetup = <T>(fn: () => T, provided?: Editor) => {
  let result!: T
  const Control = defineComponent({ setup: () => ((result = fn()), () => null) })
  mount(defineComponent({ setup: () => (provideTiptapEditor(provided), () => h(Control)) }))

  return result
}

afterEach(() => {
  editor?.destroy()
  editor = undefined
})

describe('useEditorAction', () => {
  it('is inert until there is an editor', () => {
    const action = withSetup(() => useEditorAction(markAction('bold')))

    expect([action.isVisible.value, action.canRun.value, action.isActive.value, action.run()]).toEqual([false, false, false, false])
    expect(action.label.value).toBe('Bold')
  })

  it('uses the provided editor and follows its state', async () => {
    createEditor()
    const action = withSetup(() => useEditorAction(markAction('bold')), editor)

    expect(action.run()).toBe(true)
    await nextFrames()

    expect(action.isActive.value).toBe(true)
  })

  it('stays visible but cannot run in a read-only editor, unless hidden when unavailable', async () => {
    createEditor()
    const hide = ref(false)
    const action = withSetup(() => useEditorAction(markAction('italic'), { editor, hideWhenUnavailable: hide }))

    editor!.setEditable(false)
    await nextFrames()
    expect([action.isVisible.value, action.canRun.value, action.run()]).toEqual([true, false, false])

    hide.value = true
    expect(action.isVisible.value).toBe(false)
  })

  it('is hidden without the extension behind the action', () => {
    createEditor([StarterKit.configure({ codeBlock: false })])
    const action = withSetup(() => useEditorAction(nodeAction('codeBlock'), { editor }))

    expect(action.isVisible.value).toBe(false)
  })

  it('follows an action given as a getter', () => {
    createEditor()
    const type = ref<Mark>('bold')
    const action = withSetup(() => useEditorAction(() => markAction(type.value), { editor }))

    type.value = 'strike'
    expect(action.label.value).toBe('Strike')
    expect(action.shortcut.value).toBe(formatShortcut('Mod-Shift-s'))
  })

  it('reads and sets the value of a value action', async () => {
    createEditor()
    const action = withSetup(() => useEditorAction(colorAction('color'), { editor }))

    expect(action.run('#dc2626')).toBe(true)
    await nextFrames()

    expect(action.value.value).toBe('#dc2626')
    expect(action.isActive.value).toBe(true)
  })
})

describe('formatShortcut', () => {
  it('formats for mac and other platforms', () => {
    expect(formatShortcut('Mod-Shift-z', true)).toBe('⌘⇧Z')
    expect(formatShortcut('Mod-Shift-z', false)).toBe('Ctrl+Shift+Z')
    expect(formatShortcut('Shift-Enter', true)).toBe('⇧↵')
  })
})
