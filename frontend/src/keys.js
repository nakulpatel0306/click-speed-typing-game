// A 60% ANSI board, 15 units wide. Each key is [id, label, width?, shifted?]:
// id is what a keystroke maps to, shifted is the character it types with Shift held.
const ROWS = [
  [['`', '`', 1, '~'], ['1', '1', 1, '!'], ['2', '2', 1, '@'], ['3', '3', 1, '#'], ['4', '4', 1, '$'],
    ['5', '5', 1, '%'], ['6', '6', 1, '^'], ['7', '7', 1, '&'], ['8', '8', 1, '*'], ['9', '9', 1, '('],
    ['0', '0', 1, ')'], ['-', '-', 1, '_'], ['=', '=', 1, '+'], ['backspace', 'delete', 2]],
  [['tab', 'tab', 1.5], ...'qwertyuiop'.split('').map((k) => [k, k]), ['[', '[', 1, '{'], [']', ']', 1, '}'],
    ['\\', '\\', 1.5, '|']],
  [['caps', 'caps', 1.75], ...'asdfghjkl'.split('').map((k) => [k, k]), [';', ';', 1, ':'],
    ["'", "'", 1, '"'], ['enter', 'return', 2.25]],
  [['shift-left', 'shift', 2.25], ...'zxcvbnm'.split('').map((k) => [k, k]), [',', ',', 1, '<'],
    ['.', '.', 1, '>'], ['/', '/', 1, '?'], ['shift-right', 'shift', 2.75]],
  [['ctrl-left', 'ctrl', 1.25], ['opt-left', 'opt', 1.25], ['cmd-left', 'cmd', 1.25], ['space', '', 6.25],
    ['cmd-right', 'cmd', 1.25], ['opt-right', 'opt', 1.25], ['fn', 'fn', 1.25], ['ctrl-right', 'ctrl', 1.25]],
]

export const KEYBOARD = ROWS.map((row) => {
  let x = 0
  return row.map(([id, label, width = 1, shifted]) => {
    const key = { id, label, width, shifted, centre: x + width / 2 }
    x += width
    return key
  })
})

const byChar = new Map()
for (const row of KEYBOARD) {
  for (const key of row) {
    if (key.id.length !== 1) continue
    byChar.set(key.id, { id: key.id, shift: false })
    byChar.set(key.shifted ?? key.id.toUpperCase(), { id: key.id, shift: true })
  }
}
byChar.set(' ', { id: 'space', shift: false })

const centres = new Map(KEYBOARD.flat().map((key) => [key.id, key.centre]))

// The keys a character needs. Shifted characters take the Shift on the other hand,
// the way touch typists are taught.
export function keysFor(char) {
  const hit = byChar.get(char)
  if (!hit) return []
  if (!hit.shift) return [hit.id]
  return [hit.id, centres.get(hit.id) < 7.5 ? 'shift-right' : 'shift-left']
}

const NAMED = { Backspace: 'backspace', Tab: 'tab', Enter: 'enter', CapsLock: 'caps', ' ': 'space' }
const SIDED = { Shift: 'shift', Control: 'ctrl', Alt: 'opt', Meta: 'cmd' }

// The key a keydown event came from
export function keyForEvent(event) {
  if (NAMED[event.key]) return NAMED[event.key]
  if (SIDED[event.key]) return `${SIDED[event.key]}-${event.location === 2 ? 'right' : 'left'}`
  return byChar.get(event.key)?.id ?? null
}
