import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { useApp } from '../AppContext.jsx'
import { verifyPin, hashPin, hasOwnPin } from '../lib/pin.js'
import { tr, switchLanguage } from '../lib/lang.js'
import { readLock, noteFail, clearLock, waitLeft } from '../lib/gateLock.js'

// The parent gate: the parents' PIN, or (no own PIN yet, or a forgotten
// one) a question a 4- to 7-year-old can't answer. The parent area uses
// it, and the games where a grown-up helps (the Mal-Atelier's own picture).
// With an own PIN set, the games ask for the PIN as well (they used to ask
// only the question: an older sibling who knew it got past the PIN).
// Three wrong answers in a row and the gate waits a minute (lib/gateLock.js).
const SMALL = { fontFamily:'var(--font-body)', fontSize:15, fontWeight:600, color:'var(--text-secondary)' }
const INPUT = {
  padding:'8px 10px', minHeight:44, borderRadius:8, border:'3px solid var(--px-ink)',
  background:'var(--px-parch-light)', color:'var(--px-ink)', fontFamily:'var(--font-heading)', fontSize:16,
}

/**
 * A phone held sideways: too low for the gate's question above its number
 * pad (it scrolled), so the pad goes beside it (Gate `sideways`).
 */
const LOW = '(orientation: landscape) and (max-height: 499px)'
export function useSideways(query = LOW) {
  const [low, setLow] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches)
  useEffect(() => {
    const m = window.matchMedia?.(query)
    if (!m) return
    const on = () => setLow(m.matches)
    on()
    m.addEventListener?.('change', on)
    return () => m.removeEventListener?.('change', on)
  }, [query])
  return low
}

// ── Number pad (PIN and the parent gate) ────────────────────────────────────
function NumberPad({ value, onChange, length, onEnter, disabled, low = false }) {
  // digits from the keyboard as well
  useEffect(() => {
    if (disabled) return
    const onKey = e => {
      if (/^\d$/.test(e.key) && value.length < length) onChange(value + e.key)
      else if (e.key === 'Backspace') onChange(value.slice(0, -1))
      else if (e.key === 'Enter') {
        // Enter on another focused button (OK, Abbrechen) is that button's;
        // on a digit it sends, and doesn't type the digit as well
        if (e.target.closest?.('button') && !e.target.closest('[data-pad]')) return
        e.preventDefault()
        onEnter?.()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [value, length, onChange, onEnter, disabled])

  const press = n => {
    if (n === '⌫') onChange(value.slice(0, -1))
    else if (value.length < length) onChange(value + n)
  }
  return (
    <div data-pad style={{ display:'grid', gridTemplateColumns:'repeat(3, 64px)', gap: low ? 8 : 10, justifyContent:'center' }}>
      {[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map((n, i) => n === '' ? <span key={i} /> : (
        <button key={i} className="px-btn px-btn--parch" onClick={() => press(String(n))} disabled={disabled}
          aria-label={n === '⌫' ? tr('Löschen', 'Delete') : String(n)}
          style={{ height: low ? 48 : 56, fontSize:24, fontFamily:'var(--font-pixel)' }}>{n}</button>
      ))}
    </div>
  )
}

function Dots({ count, filled }) {
  return (
    <div style={{ display:'flex', justifyContent:'center', gap:12 }}>
      {Array.from({ length: count }).map((_, i) => (
        <span key={i} className={`px-pip${i < filled ? ' px-pip--gold' : ''}`} style={{ width:22, height:22 }} />
      ))}
    </div>
  )
}

// A question a 4- to 7-year-old can't answer, as a gate where no own PIN
// is set yet (and for a forgotten PIN). The dialog used to show
// "Standard: 1234" — readable for a six-year-old. Always the harder kind
// (12–19 × 3–9): the small times table (6–9 × 6–9) of before is what an
// older sibling in the second or third class knows.
export function makeQuestion() {
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
  const a = r(12, 19), b = r(3, 9)
  return { text: `${a} × ${b}`, answer: String(a * b) }
}

/**
 *   onUnlock   the grown-up got through
 *   onCancel   closed
 *   quizOnly   a game where a grown-up helps: without an own PIN the
 *              question is enough (no PIN to set up there); with one, the
 *              PIN is asked as in the parent area. Without quizOnly (the
 *              parent area's own gate) the language can be changed here:
 *              whoever can't read it should not have to pass the gate first
 *   sideways   a phone held sideways: the number pad beside the question
 */
export default function Gate({ onUnlock, onCancel, quizOnly = false, sideways = false }) {
  const { state, dispatch } = useApp()
  const settings = state.settings
  const ownPin = hasOwnPin(settings)
  // 'pin' → enter the PIN; 'quiz' → parent question; 'set' → choose a PIN
  const [mode, setMode] = useState(ownPin ? 'pin' : 'quiz')
  const [q, setQ] = useState(makeQuestion)
  const [value, setValue] = useState('')
  const [first, setFirst] = useState(null)
  const [shake, setShake] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // after three wrong answers: the milliseconds still to wait
  const [wait, setWait] = useState(() => waitLeft(readLock()))
  useEffect(() => {
    if (!wait) return
    const id = setInterval(() => setWait(waitLeft(readLock())), 1000)
    return () => clearInterval(id)
  }, [wait > 0]) // eslint-disable-line react-hooks/exhaustive-deps

  const shakeWith = msg => { setError(msg); setShake(true); setTimeout(() => { setValue(''); setShake(false) }, 500) }
  // a wrong PIN or answer: counted, the third in a row starts the wait
  const fail = msg => {
    const left = waitLeft(noteFail())
    setWait(left)
    shakeWith(left ? '' : msg)
  }

  const length = mode === 'quiz' ? q.answer.length : 4
  const submit = async (v = value) => {
    if (busy || wait) return
    if (mode === 'pin') {
      setBusy(true)
      const ok = await verifyPin(settings, v).catch(() => false)
      setBusy(false)
      if (ok) { clearLock(); onUnlock() }
      else fail(tr('Falscher PIN', 'Wrong PIN'))
    } else if (mode === 'quiz') {
      if (v === q.answer) {
        clearLock()
        // a grown-up helps in a game (quizOnly) and there is no own PIN:
        // nothing to set up there. A forgotten PIN is set anew first.
        if (quizOnly && !ownPin) onUnlock()
        else { setMode('set'); setValue(''); setError('') }
      }
      else { fail(tr('Das stimmt nicht.', 'That’s not right.')); setQ(makeQuestion()) }
    } else if (!first) {
      setFirst(v); setValue('')
    } else if (v === first) {
      setBusy(true)
      const hash = await hashPin(v).catch(() => null)
      setBusy(false)
      if (!hash) { setFirst(null); shakeWith(tr('Die PIN konnte nicht gespeichert werden.', 'The PIN could not be saved.')); return }
      dispatch({ type: 'SET_PARENT_PIN', payload: hash })
      onUnlock()
    } else {
      setFirst(null); shakeWith(tr('Die beiden PINs waren verschieden. Bitte noch einmal.', 'The two PINs were different. Please try again.'))
    }
  }

  const change = v => {
    setValue(v); setError('')
    if (v.length === length && mode !== 'quiz') setTimeout(() => submit(v), 120)
  }

  const seconds = Math.ceil(wait / 1000)
  const title = mode === 'pin' ? tr('Eltern-PIN', 'Parent PIN') : mode === 'quiz' ? tr('Nur für Eltern', 'For parents only')
    : (first ? tr('PIN wiederholen', 'Repeat the PIN') : tr('Eigene PIN festlegen', 'Set your own PIN'))
  const hint = wait ? tr(`Zu viele falsche Versuche. Bitte warte noch ${seconds} ${seconds === 1 ? 'Sekunde' : 'Sekunden'}.`,
    `Too many wrong tries. Please wait ${seconds} more ${seconds === 1 ? 'second' : 'seconds'}.`)
    : mode === 'pin' ? tr('Bitte gib deine PIN ein.', 'Please enter your PIN.')
    : mode === 'quiz' ? tr(`Wie viel ist ${q.text}?`, `What is ${q.text}?`)
    : first ? tr('Bitte die neue PIN noch einmal eingeben.', 'Please enter the new PIN again.')
    : tr('Lege eine PIN mit vier Ziffern fest. Sie schützt den Elternbereich.', 'Choose a PIN with four digits. It protects the parent area.')

  // sideways (a phone held sideways): the number pad beside the question.
  // A small phone held upright: closer together, OK beside "Abbrechen" (OK
  // lay below the edge of the screen)
  const short = useSideways('(max-height: 700px)')
  const pad = <NumberPad low={short && !sideways} value={value} onChange={change} length={length} onEnter={() => submit()} disabled={!!wait || busy} />
  return (
    <div style={{ display:'flex', flexDirection: sideways ? 'row' : 'column', alignItems: sideways ? 'center' : undefined, gap: sideways ? 20 : 0, justifyContent:'center' }}>
    <div style={{ textAlign:'center', display:'flex', flexDirection:'column', gap: sideways || short ? 10 : 14 }}>
      <div style={{ position:'relative', fontSize: sideways || short ? 30 : 42, ...(sideways && { display:'flex', alignItems:'center', justifyContent:'center', gap:12 }) }}>
        {wait ? '⏳' : '🔐'}
        {/* the other language, in that language (as on the start screen); beside the lock, so it is never below the edge of a small screen */}
        {!quizOnly && mode !== 'set' && (
          <button className="px-btn px-btn--parch px-btn--sm" onClick={() => switchLanguage(tr('en', 'de'))} lang={tr('en', 'de')} data-language
            style={{ ...(!sideways && { position:'absolute', top:0, right:0 }), minHeight:44, fontSize:14 }}>
            {tr('English', 'Deutsch')}
          </button>
        )}
      </div>
      <div style={{ fontFamily:'var(--font-heading)', fontSize:23, fontWeight:700, color:'var(--px-ink)' }}>{title}</div>
      <div role={wait ? 'status' : undefined} data-gate-wait={wait ? seconds : undefined}
        style={{ ...SMALL, fontSize: mode === 'quiz' && !wait ? 20 : 15, color: mode === 'quiz' || wait ? 'var(--px-ink)' : SMALL.color }}>{hint}</div>
      <motion.div animate={shake ? { x:[-8,8,-6,6,-4,4,0] } : {}} transition={{ duration:0.4 }}>
        {mode === 'quiz'
          ? <div style={{ ...INPUT, display:'inline-block', minWidth:120, fontSize:26, textAlign:'center' }}>{value || ' '}</div>
          : <Dots count={4} filled={value.length} />}
      </motion.div>
      {error && <div role="alert" style={{ ...SMALL, color:'#a02c1f' }}>{error}</div>}
      {!sideways && pad}
      <div style={{ display:'flex', gap:10, justifyContent:'center', alignItems:'center', flexWrap:'wrap' }}>
        {mode === 'quiz' && (
          <button className="px-btn px-btn--green px-btn--md" onClick={() => submit()} disabled={!value || !!wait}>
            {tr('OK', 'OK')}
          </button>
        )}
        <button className="px-btn px-btn--parch px-btn--sm" onClick={onCancel}>{tr('Abbrechen', 'Cancel')}</button>
        {mode === 'pin' && (
          <button className="px-btn px-btn--parch px-btn--sm" onClick={() => { setQ(makeQuestion()); setMode('quiz'); setValue(''); setError('') }}>
            {tr('PIN vergessen?', 'Forgot your PIN?')}
          </button>
        )}
        {mode === 'set' && !ownPin && !quizOnly && (
          <button className="px-btn px-btn--parch px-btn--sm" onClick={onUnlock}>{tr('Später', 'Later')}</button>
        )}
      </div>
    </div>
    {sideways && pad}
    </div>
  )
}

/**
 * The gate on its own, as a dialog over whatever is open: for a parents'
 * step outside the parent area (a new child, another child's turn). Asks
 * like a game's gate (quizOnly): the PIN if there is one, else the question.
 *   label     what the dialog is for (screen readers)
 *   onUnlock  the grown-up got through
 *   onCancel  closed, or a tap beside it
 */
export function GateDialog({ label, onUnlock, onCancel }) {
  const sideways = useSideways()
  return createPortal(
    <div className="px-backdrop" onClick={onCancel} style={{ zIndex: 3000 }}>
      <motion.div initial={{ scale:0.85, y:20 }} animate={{ scale:1, y:0 }}
        role="dialog" aria-modal="true" aria-label={label}
        onClick={e => e.stopPropagation()}
        className="px-panel"
        style={{ padding: sideways ? '12px 18px' : '22px 18px', maxWidth: sideways ? 600 : 360, width:'100%', maxHeight:'94dvh', overflowY:'auto' }}>
        <Gate quizOnly sideways={sideways} onUnlock={onUnlock} onCancel={onCancel} />
      </motion.div>
    </div>,
    document.body,
  )
}
