/**
 * The screen stays as it is under small hands.
 *
 * Zooming: two fingers on the glass (a hand resting on the phone, a second
 * finger while dragging) zoomed the whole app in, and a child did not find
 * the way back out: only a piece of a tile was left on the screen. index.html
 * (viewport) and index.css (touch-action) forbid it. Safari on an iPhone goes
 * by neither in every version; it announces a zoom with its own gesture
 * events, and those are refused here.
 *
 * The long press: a finger that rests on a picture opened the browser's menu
 * ("Bild speichern", "In neuem Tab öffnen") over the game. It stays closed,
 * except where a grown-up needs it: in a text field (paste) and on a link.
 *
 * The double tap: small fingers tap twice. The first tap on "back", "?" or a
 * level star opened a window, the second one landed on it: beside it (the
 * window was gone again at once, "nothing happens") or on one of its buttons
 * (a level nobody had chosen started). A tap on the same spot, on a window
 * that was not there yet at the tap before, does nothing for a moment. (Only
 * there: whoever taps "back" and then quickly "Aufhören" means it.)
 */
export const wantsMenu = target => !!target?.closest?.('input, textarea, select, a[href]')

/**
 * A quick swipe in a game, where nothing scrolls (a stroke on the drawing
 * sheet, a piece dragged to its place): the browser still takes it for a
 * flick, and the next tap, wherever it lands, only for stopping it. "Fertig"
 * after a brisk stroke did nothing, the second tap worked. Taking the move
 * for ourselves ends that. The windows (hooks/useFocusTrap.js) do the same: a
 * finger that slid a little on "Weiterspielen" pressed nothing.
 * Only past the few pixels a tap may wobble, so every tap stays a tap.
 * Returns the way back.
 */
export function quietSwipes(el) {
  let from = null, touched = null
  const scrolls = n => {
    const over = (inside, box) => inside > box + 1
    const down = over(n.scrollHeight, n.clientHeight), side = over(n.scrollWidth, n.clientWidth)
    if (!down && !side) return false
    const s = getComputedStyle(n)
    return (down && /auto|scroll/.test(s.overflowY)) || (side && /auto|scroll/.test(s.overflowX))
  }
  // (the whole way up, through a shadow root as well: a window can lie in a
  // sheet that scrolls. Not the page itself: under a window it stays put)
  const still = path => {
    const [target] = path
    if (target.closest('input, textarea, select')) return false
    for (const n of path) {
      if (n === document.body || n === document.documentElement) break
      if (n.nodeType === 1 && scrolls(n)) return getComputedStyle(target).touchAction === 'none'
    }
    return true
  }
  const move = e => {
    const t = e.touches[0]
    if (from?.still && e.cancelable && Math.hypot(t.clientX - from.x, t.clientY - from.y) > 6) e.preventDefault()
  }
  const letGo = () => { touched?.removeEventListener('touchmove', move); touched = null }
  const start = e => {
    if (e.touches.length !== 1) return
    const t = e.touches[0]
    from = { x: t.clientX, y: t.clientY, still: still(e.composedPath()) }
    // on the thing itself as well: one that is gone at the first touch (a
    // popped bubble) still gets the moves, but the game around it does not
    letGo()
    touched = e.target
    touched.addEventListener('touchmove', move, { passive: false })
  }
  el.addEventListener('touchstart', start, { passive: true })
  el.addEventListener('touchmove', move, { passive: false })
  return () => { letGo(); el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move) }
}

/**
 * A tap while another finger rests on the glass. The browser makes a click
 * of a tap only when it is the only touch: with a thumb on the edge of the
 * phone (that is how small hands hold it) no button of the app worked any
 * more, and two bubbles tapped with both hands were both lost. A tap that
 * slid a little (up to SLIDE_PX) and ended on its button was lost the same
 * way. Both get their click here.
 *
 * Not while another finger is dragging something: no game expects a button
 * then. A button that is meant to be pressed with the other hand says so
 * (data-twohand).
 */
const TAP_PX = 15, SLIDE_PX = 30, TAP_MS = 700
export function tapHelper(doc) {
  const fingers = new Map()
  let due = null, last = null
  const buttonOf = t => t?.closest?.('button, [role="button"], a[href]') ?? null
  const send = tap => {
    due = null
    if (!tap.el.isConnected) return
    last = { el: tap.el, t: performance.now() }
    // (detail 1: a touch. 0 would be the keyboard for whoever asks)
    tap.el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 1, clientX: tap.x, clientY: tap.y }))
  }
  const onIt = (el, x, y) => {
    const top = doc.elementFromPoint(x, y)
    if (el.contains(top)) return true
    // it moved on under the finger (a bubble): near enough, unless a window
    // has opened over it
    if (top?.closest(WINDOW) !== el.closest(WINDOW)) return false
    const r = el.getBoundingClientRect()
    return x > r.left - 12 && x < r.right + 12 && y > r.top - 12 && y < r.bottom + 12
  }
  return {
    down(e) {
      if (e.pointerType !== 'touch') return
      if (e.isPrimary) fingers.clear()
      fingers.forEach(f => { f.shared = true })
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, el: buttonOf(e.target), shared: fingers.size > 0, far: 0 })
    },
    move(e) {
      const f = fingers.get(e.pointerId)
      if (f) f.far = Math.max(f.far, Math.hypot(e.clientX - f.x, e.clientY - f.y))
    },
    up(e) {
      const f = fingers.get(e.pointerId)
      fingers.delete(e.pointerId)
      if (!f?.el || e.timeStamp - f.t > TAP_MS) return
      const far = Math.max(f.far, Math.hypot(e.clientX - f.x, e.clientY - f.y))
      if (f.shared) {
        if (far > TAP_PX) return
        if ([...fingers.values()].some(o => o.far > TAP_PX) && !f.el.matches('[data-twohand]')) return
      } else if (far <= 8 || far > SLIDE_PX || getComputedStyle(f.el).touchAction === 'none') return
      if (!onIt(f.el, e.clientX, e.clientY)) return
      // the browser's own click comes first, if there is one
      const tap = { el: f.el, x: e.clientX, y: e.clientY }
      if (due) { clearTimeout(due.id); send(due.tap) }
      due = { tap, id: setTimeout(() => send(tap), 40) }
    },
    cancel(e) { fingers.delete(e.pointerId) },
    /** A click of the browser's own: true when it is the second one of a tap. */
    click(e) {
      if (!e.isTrusted || !e.detail) return false
      const el = buttonOf(e.target)
      if (due && due.tap.el === el) { clearTimeout(due.id); due = null; return false }
      return !!last && last.el === el && performance.now() - last.t < 300
    },
  }
}

const WINDOW = '.px-backdrop, [data-window]'
const DOUBLE_MS = 450, DOUBLE_PX = 48
/** Is this click the second half of a double tap, on a window the first half opened? */
export function doubleTapGuard(doc) {
  let seen = new WeakSet(), first = null
  return e => {
    if (!e.detail) return false             // the keyboard, a screen reader
    const win = e.target?.closest?.(WINDOW)
    if (win && !seen.has(win) && first && e.timeStamp - first.t < DOUBLE_MS && Math.hypot(e.clientX - first.x, e.clientY - first.y) < DOUBLE_PX) return true
    first = { t: e.timeStamp, x: e.clientX, y: e.clientY }
    seen = new WeakSet(doc.querySelectorAll(WINDOW))
    return false
  }
}

export function steadyScreen(doc = typeof document === 'undefined' ? null : document) {
  if (!doc) return
  const refuse = e => { if (e.cancelable) e.preventDefault() }
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) doc.addEventListener(type, refuse, { passive: false })
  // (a mouse keeps its menu: only a finger's long press)
  let touched = 0
  doc.addEventListener('touchstart', () => { touched = Date.now() }, { passive: true, capture: true })
  doc.addEventListener('contextmenu', e => {
    const finger = e.pointerType ? e.pointerType !== 'mouse' : Date.now() - touched < 2000
    if (finger && !wantsMenu(e.target)) refuse(e)
  })
  const taps = tapHelper(doc)
  for (const type of ['down', 'move', 'up', 'cancel']) doc.addEventListener(`pointer${type}`, taps[type], { passive: true, capture: true })
  const isDouble = doubleTapGuard(doc)
  doc.addEventListener('click', e => { if (taps.click(e) || isDouble(e)) { e.stopImmediatePropagation(); refuse(e) } }, { capture: true })
}
