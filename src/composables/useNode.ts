import type { Editor } from '@tiptap/core'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useTiptapEditor } from '../context'
import { applyNode, canApplyNode, isNodeActive, isNodeInSchema, isToggleNode, NODE_LABELS, NODE_SHORTCUTS, type NodeName } from '../core/nodes'
import { formatShortcut } from '../core/shortcuts'

export interface UseNodeOptions {
  type: MaybeRefOrGetter<NodeName>
  editor?: MaybeRefOrGetter<Editor | undefined>
  hideWhenUnavailable?: boolean
}

export const useNode = ({ type, editor, hideWhenUnavailable = false }: UseNodeOptions) => {
  const current = useTiptapEditor(editor)
  const node = computed(() => toValue(type))
  const canApply = computed(() => !!current.value && canApplyNode(current.value, node.value))

  return {
    editor: current,
    canApply,
    isToggle: computed(() => isToggleNode(node.value)),
    isVisible: computed(() => !!current.value && isNodeInSchema(current.value, node.value) && (!hideWhenUnavailable || canApply.value)),
    isActive: computed(() => !!current.value && isNodeActive(current.value, node.value)),
    label: computed(() => NODE_LABELS[node.value]),
    shortcut: computed(() => NODE_SHORTCUTS[node.value] && formatShortcut(NODE_SHORTCUTS[node.value]!)),
    apply: () => !!current.value && applyNode(current.value, node.value),
  }
}
