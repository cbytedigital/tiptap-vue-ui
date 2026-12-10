import { computed } from 'vue'
import { useTtvComponentOverrides, type TtvComponents } from '../context'
import TtvButton from './TtvButton.vue'
import TtvSeparator from './TtvSeparator.vue'

const defaults: TtvComponents = { Button: TtvButton, Separator: TtvSeparator }

export const useTtvComponents = () => {
  const overrides = useTtvComponentOverrides()

  return computed<TtvComponents>(() => ({ ...defaults, ...overrides?.value }))
}
