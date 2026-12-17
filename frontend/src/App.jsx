import { useCallback, useEffect, useRef, useState } from 'react'
import Keyboard from './Keyboard.jsx'
import { keyForEvent, keysFor } from './keys.js'
import { PASSAGES } from './passages.js'

// With a backend URL set, passages come from the API and finished runs are saved to it.
// Without one (the GitHub Pages build) the game runs entirely in the browser.
const API = import.meta.env.VITE_BACKEND_URL
const LEVELS = ['easy', 'medium', 'hard']

function pickLocal(level, current) {
  const options = PASSAGES[level].filter((text) => text !== current)
  return options[Math.floor(Math.random() * options.length)]
}

async function fetchPassage(level, current) {
  if (!API) return pickLocal(level, current)
  try {
    const response = await fetch(`${API}/api/practice-text?difficulty=${level}`)
    if (!response.ok) throw new Error(response.statusText)
    return (await response.json()).text
  } catch {
    return pickLocal(level, current)
  }
}

function saveResult(result) {
  if (!API) return
  // A run that can't be saved is still shown, so a failed save is left alone
  fetch(`${API}/api/results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(result),
  }).catch(() => {})
}

const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

const freshRun = () => ({ typed: '', hits: 0, misses: 0, missed: {}, startedAt: null, endedAt: null })

export default function App() {
  const [level, setLevel] = useState('medium')
  const [passage, setPassage] = useState(() => pickLocal('medium'))
  const [run, setRun] = useState(freshRun)
  const [now, setNow] = useState(Date.now())
  const [flash, setFlash] = useState(null)
  const [focused, setFocused] = useState(true)
  const input = useRef(null)
  const flashTimer = useRef(0)

  const done = run.endedAt !== null
  // `now` only ticks while a run is going, so it can trail the first keystroke for a moment
  const elapsed = run.startedAt ? Math.max(0, (run.endedAt ?? now) - run.startedAt) / 1000 : 0
  const correct = [...run.typed].filter((char, i) => char === passage[i]).length
  const wpm = elapsed > 1 ? Math.round(correct / 5 / (elapsed / 60)) : 0
  const accuracy = run.hits + run.misses ? Math.round((run.hits / (run.hits + run.misses)) * 100) : 100

  const restart = useCallback(() => {
    setRun(freshRun())
    input.current?.focus()
  }, [])

  const newPassage = useCallback(async (nextLevel = level) => {
    setLevel(nextLevel)
    setPassage(await fetchPassage(nextLevel, passage))
    restart()
  }, [level, passage, restart])

  useEffect(() => {
    if (API) fetchPassage('medium').then(setPassage)
  }, [])

  useEffect(() => {
    if (!run.startedAt || done) return
    const timer = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(timer)
  }, [run.startedAt, done])

  useEffect(() => {
    if (!done) return
    saveResult({
      wpm,
      accuracy,
      time_taken: elapsed,
      characters_typed: run.hits + run.misses,
      mistakes: run.misses,
      text_length: passage.length,
    })
    // Saved once, when the run ends, with the numbers it ended on
  }, [done])

  // Esc and Tab work from anywhere except the difficulty buttons, which keep Tab for moving
  // between controls; letters typed anywhere go to the passage
  const shortcuts = useRef(null)
  shortcuts.current = (event) => {
    const onControl = event.target.closest?.('.levels')
    if (event.key === 'Escape') {
      restart()
    } else if (event.key === 'Tab' && !onControl) {
      event.preventDefault()
      newPassage()
    } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !done
               && document.activeElement !== input.current) {
      input.current?.focus()
    }
  }
  useEffect(() => {
    const listen = (event) => shortcuts.current(event)
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [])

  const onKeyDown = (event) => {
    const id = keyForEvent(event)
    if (!id || done) return
    const expected = passage[run.typed.length]
    const ok = event.key.length !== 1 || event.key === expected
    clearTimeout(flashTimer.current)
    setFlash({ id, ok })
    flashTimer.current = setTimeout(() => setFlash(null), 140)
  }

  const onChange = (event) => {
    if (done) return
    const value = event.target.value.slice(0, passage.length)
    setRun((current) => {
      const next = { ...current, typed: value, missed: { ...current.missed } }
      // Only new characters count towards accuracy; deleting doesn't undo a mistake
      for (let i = current.typed.length; i < value.length; i++) {
        if (value[i] === passage[i]) {
          next.hits++
        } else {
          next.misses++
          const [key] = keysFor(passage[i])
          if (key) next.missed[key] = (next.missed[key] ?? 0) + 1
        }
      }
      if (!next.startedAt && value.length) next.startedAt = Date.now()
      if (value === passage) next.endedAt = Date.now()
      return next
    })
  }

  const nextKeys = done ? [] : keysFor(passage[run.typed.length])

  return (
    <div className="page">
      <header className="top">
        <h1 className="wordmark">click</h1>
        <div className="levels" role="radiogroup" aria-label="Difficulty">
          {LEVELS.map((name) => (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={level === name}
              className="level"
              onClick={() => newPassage(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </header>

      <main className="desk">
        <dl className="readout" hidden={done}>
          <div><dt>wpm</dt><dd>{wpm}</dd></div>
          <div><dt>accuracy</dt><dd>{accuracy}%</dd></div>
          <div><dt>time</dt><dd>{formatTime(elapsed)}</dd></div>
          <div><dt>progress</dt><dd>{run.typed.length}/{passage.length}</dd></div>
        </dl>

        {done ? (
          <section className="result" aria-live="polite">
            <p className="result-speed"><span>{wpm}</span> words a minute</p>
            <p className="result-line">
              {accuracy}% of your keystrokes were right, with {run.misses} {run.misses === 1 ? 'mistake' : 'mistakes'} in {formatTime(elapsed)}.
            </p>
            <div className="result-actions">
              <button type="button" className="action" onClick={restart} autoFocus>
                <kbd>esc</kbd> Try again
              </button>
              <button type="button" className="action" onClick={() => newPassage()}>
                <kbd>tab</kbd> New passage
              </button>
            </div>
          </section>
        ) : (
          <label className={`passage${focused ? '' : ' is-paused'}`}>
            <span className="sr-only">Type the passage</span>
            <textarea
              ref={input}
              className="capture"
              value={run.typed}
              onChange={onChange}
              onKeyDown={onKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onPaste={(event) => event.preventDefault()}
              autoFocus
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              spellCheck="false"
            />
            <span className="text" aria-hidden="true">
              {[...passage].map((char, i) => {
                const typed = run.typed[i]
                const state = typed === undefined ? (i === run.typed.length ? 'caret' : '') : typed === char ? 'ok' : 'bad'
                return (
                  <span key={i} className={`char ${state}`}>
                    {char}
                  </span>
                )
              })}
            </span>
            {!focused && <span className="paused-note">Click here or start typing to carry on</span>}
          </label>
        )}

        <Keyboard next={nextKeys} flash={flash} missed={done ? run.missed : null} />
        <p className="board-caption">
          {done
            ? Object.keys(run.missed).length
              ? 'The keys you missed, brightest where you missed most.'
              : 'No missed keys on this run.'
            : run.startedAt
              ? 'The next key is lit.'
              : 'Start typing to begin. The timer starts on your first key.'}
        </p>
      </main>

      <footer className="hints">
        <span><kbd>tab</kbd> new passage</span>
        <span><kbd>esc</kbd> restart</span>
      </footer>
    </div>
  )
}
