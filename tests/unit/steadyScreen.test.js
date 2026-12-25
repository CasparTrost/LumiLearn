// The screen stays as it is under small hands: no zooming by accident with
// two fingers or a double tap, no browser menu over a game after a long press.
// (tests/e2e/hands.mjs tries it with real fingers.)
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { steadyScreen, wantsMenu, doubleTapGuard, tapHelper } from '../../src/lib/steadyScreen.js'

const read = f => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8')

describe('no zooming by accident', () => {
  it('the page says so (viewport), the pages for parents can still be zoomed', () => {
    const viewport = f => /<meta name="viewport" content="([^"]*)"/.exec(read(f))[1]
    expect(viewport('index.html')).toMatch(/maximum-scale=1\b/)
    expect(viewport('index.html')).toMatch(/user-scalable=no/)
    for (const f of ['public/datenschutz.html', 'public/agb.html', 'public/impressum.html', 'public/lern-app-fuer-kinder.html']) {
      expect(viewport(f), f).not.toMatch(/user-scalable|maximum-scale/)
    }
  })
  it('a finger scrolls, two do nothing (touch-action on the root: it holds for everything inside)', () => {
    const rule = /html, body \{([^}]*)\}/.exec(read('src/index.css'))[1]
    expect(rule).toMatch(/touch-action: pan-x pan-y;/)
    expect(rule).toMatch(/-webkit-touch-callout: none;/)
  })
})

// a document that remembers its listeners
const fakeDoc = () => {
  const on = {}
  return { addEventListener: (t, f) => { on[t] = f }, fire: (t, e = {}) => {
    const ev = { cancelable: true, prevented: false, preventDefault() { this.prevented = true }, target: { closest: () => null }, ...e }
    on[t]?.(ev); return ev.prevented
  } }
}
describe('steadyScreen', () => {
  it("refuses an iPhone's zoom gesture", () => {
    const doc = fakeDoc(); steadyScreen(doc)
    for (const t of ['gesturestart', 'gesturechange', 'gestureend']) expect(doc.fire(t), t).toBe(true)
  })
  it('no menu after a long press, but in a text field, on a link and for a mouse', () => {
    const doc = fakeDoc(); steadyScreen(doc)
    const field = { closest: sel => (sel.includes('input') ? {} : null) }
    expect(doc.fire('contextmenu', { pointerType: 'touch' })).toBe(true)
    expect(doc.fire('contextmenu', { pointerType: 'mouse' })).toBe(false)
    expect(doc.fire('contextmenu', { pointerType: 'touch', target: field })).toBe(false)
    // (Safari says no pointer type: a touch just before is a finger)
    expect(doc.fire('contextmenu')).toBe(false)
    doc.fire('touchstart')
    expect(doc.fire('contextmenu')).toBe(true)
    expect(wantsMenu(field)).toBe(true)
    expect(wantsMenu(null)).toBe(false)
  })
})

describe('a double tap does not go through to the window it opened', () => {
  const win = {}
  const page = open => ({ querySelectorAll: () => (open.now ? [win] : []) })
  const click = (t, on, detail = 1, x = 40, y = 40) => ({ detail, timeStamp: t, clientX: x, clientY: y, target: { closest: () => on } })
  it('the second half is swallowed, a later tap counts', () => {
    const open = { now: false }, guard = doubleTapGuard(page(open))
    expect(guard(click(1000, null))).toBe(false)      // "?" is tapped ...
    open.now = true                                   // ... the help opens ...
    expect(guard(click(1180, win))).toBe(true)        // ... and the finger comes down again
    expect(guard(click(1700, win))).toBe(false)
  })
  it('a quick tap somewhere else on the new window is meant (back, then "Aufhören")', () => {
    const open = { now: false }, guard = doubleTapGuard(page(open))
    guard(click(1000, null))
    open.now = true
    expect(guard(click(1150, win, 1, 60, 55))).toBe(true)
    expect(guard(click(1250, win, 1, 180, 420))).toBe(false)
  })
  it('a window that was open before, and the keyboard, are not held up', () => {
    const open = { now: true }, guard = doubleTapGuard(page(open))
    guard(click(1000, win))
    expect(guard(click(1100, win))).toBe(false)
    open.now = false; const fresh = doubleTapGuard(page(open))
    fresh(click(1000, null))
    expect(fresh(click(1050, win, 0))).toBe(false)
  })
})

describe('a tap beside a resting thumb', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('getComputedStyle', () => ({ touchAction: 'manipulation' })); vi.stubGlobal('MouseEvent', class { constructor(type, o) { Object.assign(this, o, { type }) } }) })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
  const button = (twoHand = false) => {
    const el = { isConnected: true, sent: 0, closest: s => (s.startsWith('button') ? el : null), contains: x => x === el, matches: () => twoHand,
      dispatchEvent: e => { el.sent++; el.detail = e.detail }, getBoundingClientRect: () => ({ left: 0, right: 100, top: 0, bottom: 50 }) }
    return el
  }
  const nowhere = { closest: () => null }
  const ev = (id, x, y, target, t, isPrimary = id === 1) => ({ pointerId: id, clientX: x, clientY: y, target, timeStamp: t, isPrimary, pointerType: 'touch' })
  const setUp = el => { const h = tapHelper({ elementFromPoint: () => el }); h.down(ev(1, 5, 600, nowhere, 0)); return h }

  it('gets its click, once', () => {
    const el = button(), h = setUp(el)
    h.down(ev(2, 50, 25, el, 500)); h.up(ev(2, 52, 26, el, 580))
    vi.advanceTimersByTime(60)
    expect(el.sent).toBe(1)
    expect(el.detail).toBe(1)                          // a touch, not the keyboard
    expect(h.click({ isTrusted: true, detail: 1, target: el })).toBe(true)     // the browser's own comes late: swallowed
  })
  it('is left to the browser where that makes the click', () => {
    const el = button(), h = setUp(el)
    h.down(ev(2, 50, 25, el, 500)); h.up(ev(2, 50, 25, el, 560))
    expect(h.click({ isTrusted: true, detail: 1, target: el })).toBe(false)
    vi.advanceTimersByTime(60)
    expect(el.sent).toBe(0)
    const alone = button(), g = tapHelper({ elementFromPoint: () => alone })
    g.down(ev(1, 50, 25, alone, 0)); g.up(ev(1, 51, 25, alone, 70)); vi.advanceTimersByTime(60)
    expect(alone.sent).toBe(0)
  })
  it('does nothing while the other finger drags, except on a button for the other hand', () => {
    for (const twoHand of [false, true]) {
      const el = button(twoHand), h = setUp(el)
      h.move(ev(1, 90, 600, nowhere, 300))
      h.down(ev(2, 50, 25, el, 500)); h.up(ev(2, 50, 25, el, 560)); vi.advanceTimersByTime(60)
      expect(el.sent).toBe(twoHand ? 1 : 0)
    }
  })
  it('a finger that slid off, a resting palm and a touch the system took away are no taps', () => {
    const el = button(), h = setUp(el)
    h.down(ev(2, 50, 25, el, 500)); h.up(ev(2, 50, 60, el, 560))
    h.down(ev(2, 50, 25, el, 1000)); h.up(ev(2, 50, 25, el, 2000))
    h.down(ev(2, 50, 25, el, 3000)); h.cancel(ev(2, 50, 25, el, 3050)); h.up(ev(2, 50, 25, el, 3060))
    vi.advanceTimersByTime(60)
    expect(el.sent).toBe(0)
  })
  it('a single tap that slid a little and ended on its button counts', () => {
    const el = button(), h = tapHelper({ elementFromPoint: () => el })
    h.down(ev(1, 30, 25, el, 0)); h.move(ev(1, 52, 25, el, 50)); h.up(ev(1, 52, 25, el, 90)); vi.advanceTimersByTime(60)
    expect(el.sent).toBe(1)
  })
})
