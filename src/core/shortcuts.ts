const MAC_SYMBOLS: Record<string, string> = { Mod: '⌘', Shift: '⇧', Alt: '⌥', Ctrl: '⌃', Enter: '↵' }

const isMacPlatform = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

export const formatShortcut = (keys: string, isMac = isMacPlatform()) =>
  keys
    .split('-')
    .map((key) => (isMac ? (MAC_SYMBOLS[key] ?? key.toUpperCase()) : key === 'Mod' ? 'Ctrl' : key.length === 1 ? key.toUpperCase() : key))
    .join(isMac ? '' : '+')
