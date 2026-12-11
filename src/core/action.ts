import type { Editor } from '@tiptap/core'

export interface EditorAction<T = void> {
  label: string
  shortcut?: string
  isAvailable: (editor: Editor) => boolean
  canRun: (editor: Editor) => boolean
  isActive: (editor: Editor) => boolean
  getValue: (editor: Editor) => NonNullable<T> | undefined
  run: (editor: Editor, value: T) => boolean
}

export interface EditorActionDefinition<T = void> extends Pick<EditorAction<T>, 'label' | 'shortcut' | 'isAvailable' | 'run'> {
  can: (editor: Editor) => boolean
  isActive?: (editor: Editor) => boolean
  getValue?: EditorAction<T>['getValue']
}

export const defineAction = <T = void>({
  can,
  run,
  getValue = () => undefined,
  isActive = (editor) => getValue(editor) !== undefined,
  ...action
}: EditorActionDefinition<T>): EditorAction<T> => {
  const canRun = (editor: Editor) => editor.isEditable && action.isAvailable(editor) && can(editor)

  return { ...action, canRun, isActive, getValue, run: (editor, value) => canRun(editor) && run(editor, value) }
}
