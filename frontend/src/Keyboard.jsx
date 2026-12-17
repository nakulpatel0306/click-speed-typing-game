import { KEYBOARD } from './keys.js'

// The board under the passage. While you type it lights the next key and flashes each press;
// once you finish it turns into a heatmap of the keys you missed.
export default function Keyboard({ next, flash, missed }) {
  const worst = missed ? Math.max(1, ...Object.values(missed)) : 1

  return (
    <div className="board" aria-hidden="true">
      {KEYBOARD.map((row, index) => (
        <div className="board-row" key={index}>
          {row.map((key) => {
            const misses = missed?.[key.id] ?? 0
            const classes = ['key']
            if (!missed && next.includes(key.id)) classes.push('is-next')
            if (!missed && flash?.id === key.id) classes.push(flash.ok ? 'is-hit' : 'is-miss')
            if (misses) classes.push('is-heat')
            return (
              <span
                key={key.id}
                className={classes.join(' ')}
                style={{ '--w': key.width, '--heat': misses / worst }}
              >
                {key.shifted && <span className="key-shift">{key.shifted}</span>}
                <span className="key-label">{key.label}</span>
                {misses > 0 && <span className="key-count">{misses}</span>}
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}
