import { defineAction } from './action'

export type HistoryStep = 'undo' | 'redo'

const SHORTCUTS: Record<HistoryStep, string> = { undo: 'Mod-z', redo: 'Mod-Shift-z' }

const LABELS: Record<HistoryStep, string> = { undo: 'Undo', redo: 'Redo' }

/** Undoes or redoes a step; available with any extension that adds the command (`UndoRedo`, collaboration). */
export const historyAction = (step: HistoryStep) =>
  defineAction({
    label: LABELS[step],
    shortcut: SHORTCUTS[step],
    isAvailable: (editor) => step in editor.commands,
    can: (editor) => editor.can()[step](),
    run: (editor) => editor.chain().focus()[step]().run(),
  })
