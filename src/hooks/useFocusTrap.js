import { useEffect, useRef } from 'react'
import { quietSwipes } from '../lib/steadyScreen.js'

// Keyboard focus for the shell's modal dialogs (help, level sheet, profile
// switcher, PIN gate, parent area, confirm). Without it Tab walked out of a
// dialog into the tiles behind the backdrop, nothing was focused on opening,
// and after closing the focus was lost on <body>.
//
//   const ref = useFocusTrap(open, { onEscape: close })
//   <div ref={ref} role="dialog" aria-modal="true">…</div>
//
// While `active`: the first button inside (or one marked data-autofocus) gets
// the focus, Tab and Shift+Tab cycle inside, Escape calls onEscape. When it
// ends, the focus goes back to where it was — usually the button that opened
// the dialog. Dialogs can stack (a confirm over the parent area): only the
// top one handles keys.

const FOCUSABLE = [
  'button:not([disabled])', 'a[href]', 'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])',
].join(',')

const stack = []

// (into open shadow roots too: the legal pages in LegalView live in one)
function deepFocusables(el) {
  const out = []
  for (const n of el.querySelectorAll('*')) {
    if (n.matches(FOCUSABLE)) out.push(n)
    if (n.shadowRoot) out.push(...deepFocusables(n.shadowRoot))
  }
  return out
}
const focusables = el => deepFocusables(el).filter(n => n.getClientRects().length > 0)
const activeElement = () => {
  let a = document.activeElement
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement
  return a
}

export function useFocusTrap(active = true, { onEscape } = {}) {
  const ref = useRef(null)
  const escRef = useRef(onEscape)
  escRef.current = onEscape

  useEffect(() => {
    if (!active) return
    const me = {}
    stack.push(me)
    const opener = document.activeElement

    const el = ref.current
    const loud = el && quietSwipes(el)
    if (el) {
      const first = el.querySelector('[data-autofocus]') ?? focusables(el).find(n => n.tagName === 'BUTTON') ?? focusables(el)[0]
      if (first) first.focus({ preventScroll: true })
      else { el.tabIndex = -1; el.focus({ preventScroll: true }) }
    }

    const onKey = e => {
      if (stack[stack.length - 1] !== me) return
      const box = ref.current
      if (e.key === 'Escape' && escRef.current) {
        e.preventDefault()
        escRef.current()
      } else if (e.key === 'Tab' && box) {
        const list = focusables(box)
        e.preventDefault()
        if (!list.length) return
        const i = list.indexOf(activeElement())
        const next = e.shiftKey
          ? list[i <= 0 ? list.length - 1 : i - 1]
          : list[i < 0 || i === list.length - 1 ? 0 : i + 1]
        next.focus()
      }
    }
    window.addEventListener('keydown', onKey)

    return () => {
      loud?.()
      window.removeEventListener('keydown', onKey)
      stack.splice(stack.indexOf(me), 1)
      if (opener?.isConnected && typeof opener.focus === 'function') opener.focus({ preventScroll: true })
    }
  }, [active])

  return ref
}
