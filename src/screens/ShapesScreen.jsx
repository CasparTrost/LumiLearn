import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, animate, useMotionValue, useTransform, useMotionValueEvent, useAnimationControls } from 'framer-motion'
import { useApp, profileWardrobeStars } from '../AppContext.jsx'
import { HudBar, PxIcon, PxStar } from '../components/PixelUI.jsx'
import MusicButton from '../components/MusicControls.jsx'
import LumiFigure from '../components/LumiFigure.jsx'
import { ShapeFigure } from '../components/ShapeFigure.jsx'
import { Art, useBursts } from '../components/play/index.js'
import { SHAPES, CHICK, shapeLayers, firstChoiceWear, cleanShapes, cleanShape, comingSteps, firstChoiceOwed, shapesOwed, offeredFirst, shapeSrc } from '../lib/shapes.js'
import { asset } from '../lib/assets.js'
import { preloadFigure } from '../lib/figurePictures.js'
import { narrate, stopNarration, afterNarration } from '../narrator.js'
import { sfx } from '../sfx.js'
import { LINES, line } from '../lib/lumiLines.js'
import { tr } from '../lib/lang.js'
import { lumiPose, figureLayers } from '../lib/wardrobe.js'

/**
 * Lumi verwandelt sich (lib/shapes.js): who Lumi is. All five shapes stand
 * on a turntable seen a little from above: the one in front is big and in
 * the light, the others smaller and further back. The ring turns with the
 * two big arrows, by dragging or swiping it, with a tap on a shape at the
 * side, and with the arrow keys, endlessly both ways. Turning never changes
 * who Lumi is: under the shape in front a big green tick does (one clear
 * second step); the shape Lumi is now has a ring and a tick instead.
 *
 * One screen for three moments:
 *   first   the free first choice (a new child, a child from before the
 *           shapes): all five in colour, any can be taken
 *   choose  a shape won with stars: the ones not owned are in colour and
 *           can be taken; the ones owned can be chosen as always
 *   place   the shapes owned can be chosen; the ones to come are grey
 *           shadows with a present and the stars at which they come (the
 *           next one's bar fills); one whose stars are reached but that
 *           waits for the next game shows a "play" sign instead
 *
 * Lumi's sentences here (gestalt/…) are recorded; the screen works without
 * them as well (a missing recording is skipped).
 */
const rec = key => (LINES[key] ? line(key) : null)
const N = SHAPES.length
const mod = (a, n) => ((a % n) + n) % n
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// what a shape on the ring wears
const ringWear = (kind, outfit, dressAll, poof) => {
  if (kind === 'current') return outfit ?? null
  if (!dressAll || kind === 'shadow') return null
  return poof ? outfit ?? null : firstChoiceWear(outfit)
}
// How far a shape's things reach out of its square (up, and to the side
// from its middle), the furthest of the dressed shapes on the ring
function ringReach(kind, outfit, dressAll) {
  const r = { up: 1, side: 0.5 }
  for (const s of SHAPES) {
    const wear = ringWear(kind(s.id), outfit, dressAll, false)
    if (!wear) continue
    for (const pose of ['idle', 'wave', 'happy']) {
      const { reach } = s.id === CHICK ? figureLayers(pose, wear) : shapeLayers(s.id, pose, wear)
      if (!reach) continue
      r.up = Math.max(r.up, reach.up)
      r.side = Math.max(r.side, reach.left, reach.right)
    }
  }
  return r
}

// Which shape a tap hits: the drawn picture, not its square (the squares
// overlap; the one in front used to take the taps meant for the shapes
// beside it). Each picture is read once into a small canvas; a point hits
// when the picture is opaque there or within a few pixels of it.
const alphaCache = new Map()
function alphaOf(src) {
  if (alphaCache.has(src)) return alphaCache.get(src)
  const entry = { data: null }
  alphaCache.set(src, entry)
  const im = new Image()
  im.onload = () => {
    try {
      const n = 96, c = document.createElement('canvas')
      c.width = n; c.height = n
      const g = c.getContext('2d', { willReadFrequently: true })
      g.drawImage(im, 0, 0, n, n)
      entry.data = g.getImageData(0, 0, n, n).data
      entry.n = n
    } catch { entry.data = null }
  }
  im.src = asset(src)
  return entry
}
function drawnAt(src, u, v) {
  if (u < 0 || u > 1 || v < 0 || v > 1) return false
  const a = alphaOf(src)
  // not loaded yet: the middle of the square counts
  if (!a.data) return Math.abs(u - 0.5) < 0.32 && v > 0.12
  const n = a.n, r = 3
  const cx = Math.round(u * (n - 1)), cy = Math.round(v * (n - 1))
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = cx + dx, y = cy + dy
    if (x < 0 || y < 0 || x >= n || y >= n) continue
    if (a.data[(y * n + x) * 4 + 3] > 40) return true
  }
  return false
}
/** The ring item under a point: the front-most whose drawn picture is there. */
export function hitRingItem(root, x, y) {
  if (!root) return null
  const items = [...root.querySelectorAll('[data-ring-item]')]
    .map(el => ({ el, z: +getComputedStyle(el).zIndex || 0 }))
    .sort((a, b) => b.z - a.z)
  for (const { el } of items) {
    const r = el.getBoundingClientRect()
    if (!r.width) continue
    let u = (x - r.left) / r.width, v = (y - r.top) / r.height
    // a shadow is drawn smaller, standing on the same spot
    if (el.dataset.kind === 'shadow') { u = 0.5 + (u - 0.5) / 0.84; v = 1 - (1 - v) / 0.84 }
    if (drawnAt(el.dataset.src, u, v)) return el
  }
  return null
}

function useViewport() {
  const get = () => ({ w: window.innerWidth, h: window.innerHeight })
  const [v, setV] = useState(get)
  useEffect(() => {
    const on = () => setV(get())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return v
}

export default function ShapesScreen() {
  const { state, dispatch } = useApp()
  const profile = state.profiles[state.activeProfileId]
  const stars = profileWardrobeStars(profile)
  const owned = cleanShapes(profile?.shapes)
  const current = cleanShape(profile?.shape, profile?.shapes)
  const first = firstChoiceOwed(profile)
  const owed = shapesOwed(profile, stars)
  // fixed when the screen opens: a choice made here turns it into the place
  const [mode, setMode] = useState(() => (first ? 'first' : owed > 0 ? 'choose' : 'place'))
  const coming = comingSteps(profile, stars)

  // the free first choice, once made: this one is Lumi now, the others stay
  // in colour until the screen goes home
  const [taken, setTaken] = useState(null)
  const chosen = useRef(false)
  const after = useChoiceTimers()
  const home = () => {
    after.stop()
    stopNarration()
    dispatch({ type: 'NAVIGATE', payload: 'home' })
  }
  const open = useRef(false)
  useEffect(() => {
    open.current = true
    if (first && profile) offeredFirst.add(profile.id)
    const t = setTimeout(() => { if (mode !== 'place') narrate([rec('gestalt/aussuchen')]) }, 500)
    return () => {
      clearTimeout(t); stopNarration()
      open.current = false
      // the free first choice left without choosing, by the button or by the
      // phone's own back button (counted: it stops opening by itself; a
      // moment later, as React's StrictMode closes and opens a screen once)
      if (first) setTimeout(() => { if (!open.current && !chosen.current) dispatch({ type: 'SHAPE_OFFER_CLOSED' }) }, 0)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // what a shape is on the ring now
  const kind = id => {
    if (mode === 'first') return id === taken ? 'current' : 'free'
    if (owned.includes(id)) return id === current ? 'current' : 'owned'
    return mode === 'choose' ? 'free' : 'shadow'
  }

  const [poof, setPoof] = useState(null)
  // a quick second tap on the tick does nothing: the show runs at least 1.2 s
  const lock = useRef(0)
  const choose = id => {
    const k = kind(id)
    if (taken || k === 'current' || k === 'shadow' || Date.now() - lock.current < 1200) return
    lock.current = Date.now()
    stopNarration()
    chosen.current = true
    // its clothes in all its poses, for the home screen and the games
    preloadFigure(id, profile?.outfit ?? null)
    if (mode === 'first') { setTaken(id); dispatch({ type: 'SHAPE_FIRST', payload: id }) }
    else if (k === 'free') dispatch({ type: 'SHAPE_CHOOSE', payload: id })
    else dispatch({ type: 'SHAPE_SET', payload: id })
    setPoof({ id, at: Date.now() })
    // the first choice: the chick is new, not "again" (gestalt/chick is for turning back)
    const say = mode === 'first' && id === CHICK && LINES['gestalt/kueken-neu'] ? 'gestalt/kueken-neu' : `gestalt/${id}`
    // the first choice goes home once the sentence is said (and the show seen)
    after.say(rec(say), mode === 'first' ? { then: home, minMs: 2350, maxMs: 7000 } : null)
    if (mode === 'choose') setMode('place')
  }

  const { w, h } = useViewport()
  const hud = w < 521 ? 72 : 80
  const start = Math.max(0, SHAPES.findIndex(s => s.id === (mode === 'choose' ? SHAPES.find(x => !owned.includes(x.id))?.id : current ?? CHICK)))

  return (
    <div data-shapes-screen={mode}
      style={{ height: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden', overscrollBehavior: 'contain',
        background: 'radial-gradient(ellipse at 50% 70%, #fff6d6 0%, #ffe2a6 45%, #e9b873 100%)' }}>
      <HudBar style={{ position: 'relative', zIndex: 10, minHeight: hud }}>
        <button className="px-btn px-btn--wood px-btn--icon" onClick={home} aria-label={tr('Zur Startseite', 'To the home screen')}><PxIcon name="back" size={20} color="#fff" /></button>
        {/* who Lumi is now */}
        <motion.span key={current ?? 'none'} initial={poof ? { scale: 0.3 } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }} data-hud-lumi>
          <LumiFigure size={44} style={{ display: 'block' }} />
        </motion.span>
        <span className="px-title hud-hide-sm" style={{ flex: 1, minWidth: 0, fontSize: 'clamp(18px,3vw,28px)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tr('Tolubi verwandelt sich', 'Change Tolubi')}</span>
        <span className="hud-only-sm" style={{ flex: 1 }} />
        <span className="px-chip" aria-label={tr(`${stars} Sterne`, `${stars} ${stars === 1 ? 'star' : 'stars'}`)} style={{ fontFamily: 'var(--font-heading)', flexShrink: 0 }}>
          <PxStar size={22} /> {stars}
        </span>
        <MusicButton />
      </HudBar>
      {/* the shape Lumi is now wears the child's clothes; the others stand plain ("this one is me").
          The free first choice of a child from before the shapes, who may already dress the chick:
          every shape in those clothes (the chick is dressed everywhere else; undressed here it was
          not the child's Lumi, and the clothes stay whichever shape is chosen) */}
      <Ring w={w} h={h - hud} start={start} kind={kind} coming={coming} stars={stars} poof={poof} onChoose={choose} outfit={profile?.outfit ?? null} dressAll={mode === 'first'} chosen={taken} onNext={home} />
    </div>
  )
}

/**
 * What follows a choice: a moment later Lumi says who it is now, and then
 * (`then`) the app goes on. All of it ends with the screen: a child that
 * went back at once and started a game was thrown out of it seconds later,
 * when the sentence of the ring would have ended.
 */
export function useChoiceTimers() {
  const timer = useRef(null), wait = useRef(null)
  const stop = () => { clearTimeout(timer.current); wait.current?.(); wait.current = null }
  useEffect(() => stop, [])
  return {
    stop,
    say(part, next = null) {
      stop()
      timer.current = setTimeout(() => {
        narrate([part])
        if (next) wait.current = afterNarration(next.then, { minMs: next.minMs, maxMs: next.maxMs })
      }, 450)
    },
  }
}

// ── The turntable ───────────────────────────────────────────────────────────
// `chosen`: the choice is made and the app goes on by itself in a moment
// (`onNext`). The ring then stands still: Lumi has its green ring and tick,
// the arrows and the green tick are gone, and a button to go on at once
// takes their place. (The ring used to stay as it was for up to seven
// seconds. Nothing said that the choice was taken, children tapped the tick
// again or turned on and "chose" a second one that was never saved.)
export function Ring({ w, h, start, kind, coming = {}, stars = 0, poof, onChoose, outfit, dressAll = false, chosen = null, onNext }) {
  const sideways = w > h && h < 500
  const wide = !sideways && (w > h || w >= 700)
  const ACTION = 92
  const stageH = h - ACTION - (sideways ? 6 : 16)
  // the shape in front, and how far the ones behind rise (seen from above;
  // flatter on a phone held sideways)
  const upright = !sideways && !wide
  // a tall hat reaches above the square and wings beside it (the body keeps
  // its size): sideways the shape in front is a little smaller, so the hat
  // stays clear of the bar, and the ones beside it stand in from the edge
  const kinds = SHAPES.map(s => kind(s.id)).join()
  // (the outfit put on in the puff of the first choice is left out: nothing moves then)
  const reach = useMemo(() => ringReach(kind, outfit, dressAll), [kinds, outfit, dressAll]) // eslint-disable-line react-hooks/exhaustive-deps
  const hatUp = Math.max(1.04, reach.up)
  const front = Math.round(Math.max(110, Math.min(sideways ? Math.min(stageH * 0.86, (stageH * 1.032 - (hatUp > 1.04 ? 12 : 0)) / (hatUp + 0.16)) : stageH / 1.45, wide ? Math.min(w * 0.36, 380) : w * 0.64, 380)))
  // (a phone held upright is tall: the ones behind rise higher, so the ring
  // fills the screen instead of sitting low under an empty sky)
  const lift = sideways ? front * 0.1 : upright ? Math.max(front * 0.56, Math.min(front * 0.8, (stageH - front * 0.7) * 0.42)) : front * 0.22
  // the shapes beside the one in front stand a little further out and smaller, so it clearly leads
  // (and never so far out that wings at the side pass the screen's edge:
  // the ones beside the one in front stand at 72°, this small)
  const fall = upright ? 3 : 2.2
  const sideScale = 0.36 + 0.64 * Math.pow((Math.cos(2 * Math.PI / N) + 1) / 2, fall)
  const R = Math.min(sideways ? Math.min(w * 0.32, 320) : wide ? Math.min(w * 0.34, 420) : w * 0.33,
    (w / 2 - 6 - sideScale * front * reach.side) / Math.sin(2 * Math.PI / N))
  const step = Math.max(80, R * 0.9)    // pixels of drag for one shape

  // the pictures a shape shows when it comes to the front, loaded at once
  // (a shape arriving in front blinked away while its waving picture loaded),
  // plain and in the clothes it puts on when it is chosen
  useEffect(() => {
    for (const s of SHAPES) {
      preloadFigure(s.id, null, ['idle', 'wave', 'happy'])
      if (outfit && kind(s.id) !== 'shadow') preloadFigure(s.id, outfit, ['idle', 'wave', 'happy'])
    }
  }, [outfit]) // eslint-disable-line react-hooks/exhaustive-deps
  const rot = useMotionValue(start)
  const [at, setAt] = useState(start)        // the shape in front (index, endless)
  useMotionValueEvent(rot, 'change', v => { const r = Math.round(v); if (r !== at) setAt(r) })
  const frontIdx = mod(at, N)
  const frontShape = SHAPES[frontIdx]
  const reduce = reduceMotion()

  // where the ring is turning to (a whole number: a shape in front). Every
  // step counts from there, not from where the ring happens to be: of three
  // quick taps on an arrow one was lost
  const goal = useRef(start)
  const turnTo = (target, quiet = false) => {
    goal.current = target
    if (!quiet) sfx.pop()
    if (reduce) { rot.set(target); return }
    animate(rot, target, { type: 'spring', stiffness: 170, damping: 22 })
  }
  // touched while it was turning and let go again: on to where it was going
  // (it stayed standing between two shapes)
  const settle = () => { if (rot.get() !== goal.current) turnTo(goal.current, true) }
  const turn = d => { if (!chosen && !drag.current?.moved) turnTo(goal.current + d) }
  // a shape at the side: the shortest way round to it
  const bring = i => {
    let d = mod(i - goal.current, N)
    if (d > N / 2) d -= N
    if (d) turnTo(goal.current + d)
    else settle()
  }

  // keys
  useEffect(() => {
    const on = e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1) }
      if (e.key === 'ArrowRight') { e.preventDefault(); turn(1) }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  // dragging: the ring follows the finger and snaps to the nearest shape; a
  // quick swipe turns it by one, never more; a touch that hardly moves is a tap
  const drag = useRef(null)
  const ringRef = useRef(null)
  // (one finger turns it: a second one on the ring, a resting hand, is not
  // followed; the ring jumped to and fro between the two)
  const down = e => {
    if (chosen || drag.current || (e.button !== undefined && e.button !== 0)) return
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, r: rot.get(), t: Date.now(), moved: false, trail: [{ x: e.clientX, t: Date.now() }] }
    rot.stop()
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const move = e => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 8) d.moved = true
    if (d.moved) rot.set(d.r - dx / step)
    // the last moments of the finger: how fast it was going when let go
    const now = Date.now()
    d.trail.push({ x: e.clientX, t: now })
    while (d.trail.length > 2 && now - d.trail[1].t > 160) d.trail.shift()
  }
  const up = e => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.moved) {
      const item = hitRingItem(ringRef.current, d.x, d.y)
      const i = item ? +item.dataset.ringItem : null
      if (i != null && i !== mod(goal.current, N)) { bring(i); return }
      settle()
      if (i != null) frontTap(SHAPES[i].id)
      return
    }
    const dx = e.clientX - d.x
    let target = Math.round(rot.get())
    // a quick swipe (a fling) turns by exactly one, however far the finger
    // flew (a hard swipe on a phone turned three shapes past); a slow drag
    // goes where it was dragged
    // (a fling: short, or still fast when let go; at least 0.6 px a millisecond)
    const now = Date.now(), from = d.trail[0]
    const speed = Math.abs(e.clientX - from.x) / Math.max(16, now - from.t)
    const quick = Math.abs(dx) > 30 && (now - d.t < 350 || speed > 0.6)
    if (quick) target = Math.round(d.r) - Math.sign(dx)
    turnTo(target)
  }

  // the touch was taken away (a call, the phone's own gesture)
  const lost = e => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    turnTo(d.moved ? Math.round(rot.get()) : goal.current, true)
  }

  // the shape in front tapped: a shadow shakes and shows the missing stars
  const [shake, setShake] = useState(null)
  const [wish, setWish] = useState(null)
  const wishTimer = useRef(null)
  const told = useRef(false)
  useEffect(() => () => clearTimeout(wishTimer.current), [])
  const frontTap = id => {
    if (kind(id) !== 'shadow') return
    setShake(id + Date.now())
    sfx.bump()
    setWish(id)
    clearTimeout(wishTimer.current)
    wishTimer.current = setTimeout(() => setWish(null), 2600)
    if (!told.current) { told.current = true; narrate([rec('schrank/eingepackt')]) }
  }
  useEffect(() => { setWish(null) }, [frontIdx])

  const [bursts, burst] = useBursts()
  useEffect(() => {
    if (!poof) return
    sfx.whoosh()
    // (the stars come from the shape chosen, looked up by its name: a ref
    // handed from shape to shape stayed with the first one, and the stars
    // flew from the chick at the side)
    const t = setTimeout(() => { sfx.sparkle(); burst(ringRef.current?.querySelector(`[data-shape="${poof.id}"]`), 'stars', 14) }, 250)
    return () => clearTimeout(t)
  }, [poof]) // eslint-disable-line react-hooks/exhaustive-deps
  // the button to go on, a moment after the choice (a double tap on the tick must not hit it)
  const [next, setNext] = useState(false)
  useEffect(() => {
    if (!chosen || !onNext) return
    const t = setTimeout(() => setNext(true), 1200)
    return () => clearTimeout(t)
  }, [chosen]) // eslint-disable-line react-hooks/exhaustive-deps

  const k = kind(frontShape.id)
  // the tick confirms only on a tap that does not move (a drag that starts
  // on it never chooses); a key press on it (no pointer) does
  const press = useRef(null)
  const tickDown = e => { press.current = { x: e.clientX, y: e.clientY } }
  const tickClick = e => {
    const p = press.current
    press.current = null
    if (e.detail !== 0 && p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) return
    if (e.detail !== 0 && !p) return
    // only the shape that stands in front (or is just arriving), never one
    // that is passing by
    if (frontIdx !== mod(goal.current, N) || drag.current?.moved) return
    onChoose(frontShape.id)
  }
  // the feet of the shape in front: the ring in the middle of its room
  const above = Math.max(front * hatUp, 2 * lift + front * 0.5 * hatUp / 1.04), below = front * 0.16
  const base = Math.round(Math.min(stageH - below, (stageH + above - below) / 2))
  return (
    <div style={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column' }}>
      <div ref={ringRef} data-ring={frontShape.id} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={lost} onLostPointerCapture={lost} data-chosen={chosen ?? undefined}
        role="group" aria-roledescription={tr('Karussell', 'carousel')} aria-label={tr('Tolubis Figuren', "Tolubi's characters")}
        style={{ position: 'relative', height: stageH, marginTop: sideways ? 4 : 12, touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', cursor: 'grab', overflow: 'visible' }}>
        {/* the turntable */}
        <div aria-hidden="true" style={{
          position: 'absolute', left: '50%', top: base - lift * 2 - front * 0.13, width: Math.min(w - 12, R * 2 + front * 0.7), height: lift * 2 + front * 0.27, transform: 'translateX(-50%)',
          borderRadius: '50%', background: 'radial-gradient(ellipse at 50% 40%, #d8f0b8 0%, #a8d982 60%, #7fb85c 100%)', border: '4px solid var(--px-ink)', boxShadow: '0 8px 0 rgba(42,27,61,0.25)',
        }} />
        {/* the light on the one in front */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: base - front * 0.12, width: front * 0.9, height: front * 0.22, transform: 'translateX(-50%)', borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(255,240,170,0.95) 0%, rgba(255,240,170,0) 72%)' }} />
        {SHAPES.map((s, i) => (
          <RingItem key={s.id} i={i} shape={s} rot={rot} R={R} fall={fall} lift={lift} size={front} base={base} cx={w / 2} reduce={reduce}
            front={i === frontIdx} kind={kind(s.id)} coming={coming[s.id]} stars={stars} shake={shake?.startsWith(s.id) ? shake : null}
            poof={poof?.id === s.id ? poof.at : null} outfit={outfit} dressAll={dressAll} />
        ))}
        {/* the stars still missing, beside the shadow in front */}
        {wish && coming[wish]?.step && (
          <div style={{ position: 'absolute', left: '50%', top: Math.max(4, base - front - 46), transform: 'translateX(-50%)', zIndex: 300, pointerEvents: 'none' }}>
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }} data-wish={coming[wish].step - stars}
              style={{ background: '#fffdf7', border: '3px solid var(--px-ink)', borderRadius: 16, padding: '6px 10px', boxShadow: '0 4px 0 rgba(42,27,61,0.3)' }}>
              <StarsNeeded c={coming[wish]} stars={stars} />
            </motion.div>
          </div>
        )}
        {/* the arrows beside the ring; on a phone held upright they sit in the row of the tick */}
        {!upright && !chosen && <Arrow side="left" onClick={() => turn(-1)} top={base - front * 0.55} sideways={sideways} />}
        {!upright && !chosen && <Arrow side="right" onClick={() => turn(1)} top={base - front * 0.55} sideways={sideways} />}
      </div>
      {/* under the shape in front: the green tick, or nothing for Lumi now */}
      <div style={{ height: ACTION, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 20 }}>
        {upright && !chosen && <Arrow side="left" onClick={() => turn(-1)} top={ACTION / 2} sideways />}
        {upright && !chosen && <Arrow side="right" onClick={() => turn(1)} top={ACTION / 2} sideways />}
        {/* one tick for whichever shape is in front, never one per shape taking
            turns (AnimatePresence mode="wait"): after two quick taps on an
            arrow the leaving tick stayed, the dino's under the unicorn, and
            a tap on it chose the dino or nothing at all */}
        {next && (
            <motion.button key="next" type="button" onClick={onNext} aria-label={tr('Weiter', 'Next')} data-next
              initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }} whileTap={{ scale: 0.9 }}
              style={{ ...ROUND, width: 76, height: 76, background: 'radial-gradient(circle at 35% 30%, #8fe87e, #3aa63a 70%)', boxShadow: '0 5px 0 rgba(42,27,61,0.4)' }}>
              <PxIcon name="play" size={32} color="#fff" style={{ marginLeft: 6 }} />
            </motion.button>
        )}
        {!chosen && (k === 'free' || k === 'owned') && (
            <motion.button key="ok" type="button" onPointerDown={tickDown} onClick={tickClick} aria-label={tr(`${frontShape.name}: so soll Tolubi aussehen`, `${frontShape.name}: make Tolubi look like this`)} data-confirm={frontShape.id}
              initial={{ scale: 0 }} animate={{ scale: [1, 1.08, 1] }}
              transition={{ scale: { duration: 1.2, repeat: Infinity, delay: 0.3 } }} whileTap={{ scale: 0.9 }}
              style={{ ...ROUND, width: 76, height: 76, background: 'radial-gradient(circle at 35% 30%, #8fe87e, #3aa63a 70%)', boxShadow: '0 5px 0 rgba(42,27,61,0.4)' }}>
              <svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true"><path d="M4.5 12.5 L10 18 L19.5 6.5" stroke="#fff" strokeWidth="3.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </motion.button>
        )}
      </div>
      {bursts}
    </div>
  )
}

// the round buttons of the ring
const ROUND = { all: 'unset', boxSizing: 'border-box', cursor: 'pointer', borderRadius: '50%', border: '4px solid var(--px-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }

/** A big arrow that turns the ring by one. */
function Arrow({ side, onClick, top, sideways }) {
  const left = side === 'left'
  return (
    <motion.button type="button" onClick={onClick} onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()}
      aria-label={left ? tr('Nach links drehen', 'Turn left') : tr('Nach rechts drehen', 'Turn right')} data-turn={side} whileTap={{ scale: 0.88 }}
      style={{ ...ROUND, position: 'absolute', top: top - 32, [side]: sideways ? 14 : 'clamp(8px, 2.5vw, 28px)', zIndex: 250,
        width: 64, height: 64, background: '#ffc93c', boxShadow: '0 5px 0 rgba(42,27,61,0.35)' }}>
      <svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true">
        <path d={left ? 'M15 4.5 L7.5 12 L15 19.5' : 'M9 4.5 L16.5 12 L9 19.5'} stroke="#2a1b3d" strokeWidth="3.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </motion.button>
  )
}

/** One shape on the ring: placed by its angle, always upright, never mirrored. */
function RingItem({ i, shape, rot, R, fall, lift, size, base, cx, reduce, front, kind, coming, stars, shake, poof, outfit, dressAll }) {
  const ang = v => (i - v) * 2 * Math.PI / N
  const depth = v => (Math.cos(ang(v)) + 1) / 2              // 1 in front, 0 at the back
  const x = useTransform(rot, v => cx + Math.sin(ang(v)) * R - size / 2)
  const y = useTransform(rot, v => base - size - (1 - depth(v)) * 2 * lift)
  const scale = useTransform(rot, v => 0.36 + 0.64 * Math.pow(depth(v), fall))
  const zIndex = useTransform(rot, v => Math.round(depth(v) * 100))
  // the tick under Lumi now stays at least 32 px wide when it stands small at the side
  const TICK = Math.max(30, size * 0.16)
  const tickScale = useTransform(scale, s => Math.max(1, 34 / (TICK * s)))
  const shadow = kind === 'shadow'
  const mood = front ? (kind === 'current' ? 'happy' : 'wave') : 'idle'
  // only the shape Lumi is now is dressed (all of them with the hat in the first choice of a dressed child)
  const wear = ringWear(kind, outfit, dressAll, !!poof)
  // a tall hat makes the figure smaller in its square; here the body keeps
  // its full size (the one in front leads), the hat reaches higher instead
  const shrink = wear ? Math.min(1, (shape.id === CHICK ? figureLayers(lumiPose(mood), wear) : shapeLayers(shape.id, lumiPose(mood), wear)).scale) : 1
  const S = size / shrink
  // coming to the front it hops, tapped as a shadow it shakes, chosen it hops
  // again (by controls, not by a new element: that drew all its pictures anew)
  const body = useAnimationControls()
  useEffect(() => {
    if (front && !shadow && !reduce) body.start({ y: [0, -size * 0.1, 0, -size * 0.04, 0], rotate: 0, transition: { duration: 0.8, ease: 'easeOut' } })
    else body.start({ y: 0, rotate: 0, transition: { duration: 0.15 } })
  }, [front, shadow, poof]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (shake) body.start({ rotate: [0, -10, 9, -6, 4, 0], transition: { duration: 0.5, ease: 'easeOut' } })
  }, [shake]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <motion.div data-ring-item={i} data-shape={shape.id} data-kind={kind} data-front={front ? '1' : undefined}
      data-src={shapeSrc(shape.id === CHICK ? null : shape.id, lumiPose(mood))}
      aria-label={shadow ? tr(`Geschenk${coming?.step ? `, ${coming.step} Sterne` : ''}`, `Present${coming?.step ? `, ${coming.step} stars` : ''}`)
        : `${shape.name}${kind === 'current' ? tr(', das ist Tolubi', ', this is Tolubi') : ''}`}
      style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, x, y, scale, zIndex, transformOrigin: '50% 100%', cursor: front ? 'default' : 'pointer' }}>
      <motion.div key={reduce && front ? 'f' : 'b'} initial={reduce && front ? { opacity: 0 } : false} animate={reduce ? { opacity: 1 } : undefined}
        style={{ width: '100%', height: '100%', position: 'relative' }}>
        {/* Lumi now: a green ring on the floor and a tick */}
        {kind === 'current' && (
          <span aria-hidden="true" style={{ position: 'absolute', left: '12%', right: '12%', bottom: '-3%', height: '13%', borderRadius: '50%', border: '5px solid #3aa63a', boxShadow: '0 0 0 3px #fff' }} />
        )}
        <motion.div animate={body}
          style={{ width: '100%', height: '100%', transformOrigin: '50% 100%', filter: shadow ? 'none' : 'drop-shadow(0 4px 0 rgba(42,27,61,0.2))' }}>
          {shadow
            // a shape to come: a light grey shadow, smaller than the shapes owned
            ? <ShapeFigure id={shape.id} size={size} style={{ display: 'block', filter: 'brightness(0) invert(0.86)', transform: 'scale(0.84)', transformOrigin: '50% 100%' }} />
            : shape.id === CHICK
              ? <LumiFigure shape={null} outfit={wear} mood={mood} size={S} style={{ display: 'block', marginLeft: (size - S) / 2, marginTop: size - S }} />
              : <ShapeFigure id={shape.id} mood={mood} size={S} outfit={wear} style={{ display: 'block', marginLeft: (size - S) / 2, marginTop: size - S }} />}
        </motion.div>
        {kind === 'current' && (
          // on the green ring at its feet, in front of it: it belongs to this shape and covers none behind
          <motion.span aria-hidden="true" data-current-tick style={{ position: 'absolute', left: '50%', bottom: '-9%', x: '-50%', scale: tickScale, transformOrigin: '50% 50%', zIndex: 2, width: TICK, height: TICK, borderRadius: '50%', background: '#3aa63a', border: '3px solid #fff', color: '#fff', fontWeight: 800, fontSize: Math.max(18, size * 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 0 rgba(42,27,61,0.35)' }}>✓</motion.span>
        )}
        {shadow && <ShadowSign c={coming} stars={stars} size={size} />}
        {poof && <Poof key={poof} size={size} />}
      </motion.div>
    </motion.div>
  )
}

/** A shape still to come: a present, and the stars at which it comes (or "after a game"). */
function ShadowSign({ c, stars, size }) {
  if (!c) return null
  const share = c.next ? Math.max(0, Math.min(1, (stars - c.from) / Math.max(1, c.step - c.from))) : 0
  return (
    <>
      <motion.span aria-hidden="true" animate={c.waits ? { scale: [1, 1.08, 1] } : {}} transition={{ duration: 1.2, repeat: Infinity }}
        style={{ position: 'absolute', right: '8%', bottom: '18%', filter: c.waits ? 'drop-shadow(0 0 10px rgba(255,214,90,1))' : undefined }}>
        <Art art="🎁" size={Math.round(size * 0.3)} />
      </motion.span>
      {c.waits ? (
        // its stars are there: it comes after the next game (a play sign, as on the home screen's "Spielen!")
        <span aria-hidden="true" data-waits style={{ position: 'absolute', left: '50%', bottom: '8%', transform: 'translateX(-50%)', width: Math.max(44, size * 0.2), height: Math.max(44, size * 0.2), borderRadius: '50%', background: '#5cc45a', border: '4px solid var(--px-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 3px 0 rgba(42,27,61,0.35)' }}>
          <PxIcon name="play" size={Math.max(20, size * 0.09)} color="#fff" />
        </span>
      ) : c.step ? (
        <>
          <span aria-hidden="true" data-step={c.step} style={{
            position: 'absolute', left: '50%', bottom: c.next ? '11%' : '6%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 2,
            background: 'var(--px-ink)', color: '#fff', borderRadius: 12, padding: '2px 10px 2px 5px', fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: Math.max(16, size * 0.08), lineHeight: 1.3,
          }}><PxStar size={Math.max(16, size * 0.08)} />{c.step}</span>
          {c.next && (
            <span aria-hidden="true" data-progress={`${Math.round(share * 100)}%`} style={{ position: 'absolute', left: '22%', right: '22%', bottom: '3%', height: Math.max(10, size * 0.045), borderRadius: 6, background: '#fff', overflow: 'hidden', border: '2px solid var(--px-ink)' }}>
              <span style={{ display: 'block', height: '100%', width: `${share * 100}%`, background: 'linear-gradient(90deg, #ffe680, #ffc93c)' }} />
            </span>
          )}
        </>
      ) : null}
    </>
  )
}

/** Lumi turns into another shape: a puff of cloud. */
function Poof({ size }) {
  const puffs = [[-0.28, -0.1], [0.26, -0.14], [0, -0.32], [-0.18, 0.12], [0.2, 0.1], [0, 0]]
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, pointerEvents: 'none', zIndex: 5 }}>
      {puffs.map(([dx, dy], i) => (
        <motion.span key={i} initial={{ scale: 0.2, opacity: 0.95, x: -size * 0.17, y: -size * 0.17 }}
          animate={{ scale: [0.2, 1.25, 1.4], opacity: [0.95, 0.9, 0], x: dx * size - size * 0.17, y: dy * size - size * 0.17 }}
          transition={{ duration: 0.9, delay: i * 0.03, ease: 'easeOut' }}
          style={{ position: 'absolute', width: size * 0.34, height: size * 0.34, borderRadius: '50%', background: 'radial-gradient(circle at 40% 35%, #fff 0%, #f4f1ff 60%, #d9d2f0 100%)' }} />
      ))}
    </div>
  )
}

/** The stars still missing: up to five as outlines to count, more as a bar up to the number. */
function StarsNeeded({ c, stars }) {
  const n = c.step - stars
  const share = Math.max(0, Math.min(1, (stars - c.from) / Math.max(1, c.step - c.from)))
  if (c.waits) return (
    <span role="img" aria-label={tr('Nach dem nächsten Spiel', 'After the next game')} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ width: 34, height: 34, borderRadius: '50%', background: '#5cc45a', border: '3px solid var(--px-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><PxIcon name="play" size={16} color="#fff" /></span>
    </span>
  )
  if (n > 5 || !c.next) return (
    <span role="img" aria-label={tr(`Noch ${n} Sterne`, `${n} more ${n === 1 ? 'star' : 'stars'}`)} style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 20, lineHeight: '24px', color: 'var(--px-ink)', whiteSpace: 'nowrap' }}>
      <span style={{ display: 'block', width: 64, height: 12, borderRadius: 6, background: '#fff', overflow: 'hidden', border: '2px solid var(--px-ink)' }}>
        <span style={{ display: 'block', height: '100%', width: `${(c.next ? share : 0) * 100}%`, background: 'linear-gradient(90deg, #ffe680, #ffc93c)' }} />
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}><PxStar size={22} />{c.step}</span>
    </span>
  )
  return (
    <span role="img" aria-label={tr(`Noch ${n} Sterne`, `${n} more ${n === 1 ? 'star' : 'stars'}`)} style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" width={24} height={24} style={{ display: 'block' }}>
          <path d="M12 2l3 6.3 6.9.9-5 4.8 1.3 6.8L12 17.5l-6.2 3.3 1.3-6.8-5-4.8 6.9-.9z" fill="#fff" stroke="#2a1b3d" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      ))}
    </span>
  )
}

