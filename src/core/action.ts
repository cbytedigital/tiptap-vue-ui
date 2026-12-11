import type { Editor } from '@tiptap/core'

/** An editor action and its rules, usable from the toolbar, a menu or an own button. */
export interface EditorAction<T = void> {
  label: string
  /** In Tiptap notation, e.g. `Mod-b`. */
  shortcut?: string
  /** Whether the editor has the extension behind the action. */
  isAvailable: (editor: Editor) => boolean
  /** Whether `run` would succeed: editable, available and allowed at the selection. */
  canRun: (editor: Editor) => boolean
  isActive: (editor: Editor) => boolean
  /** The current value; `run` may accept more, such as `null` to remove it. */
  getValue: (editor: Editor) => NonNullable<T> | undefined
  run: (editor: Editor, value: T) => boolean
}

export interface EditorActionDefinition<T = void> extends Pick<EditorAction<T>, 'label' | 'shortcut' | 'isAvailable' | 'run'> {
  /** Whether the editor allows the action at the selection; `editable` and `isAvailable` are checked first. */
  can: (editor: Editor) => boolean
  /** Defaults to having a value. */
  isActive?: (editor: Editor) => boolean
  getValue?: EditorAction<T>['getValue']
}

/** Completes a definition into an action whose `run` only runs when `canRun` holds. */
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
