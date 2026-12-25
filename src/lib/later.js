import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { afterNarration } from '../narrator.js'
import { usePaused } from './pause.js'

/**
 * Timers whose clock stops. Held, every timer keeps the time it had left;
 * let go, they run on in the order they were due. (The games used to ask
 * every 250 ms whether the pause was over: two steps of one scene that both
 * fell into the pause could come back in the wrong order.)
 */
export function pausableTimers(now = () => performance.now()) {
  const all = new Set()
  let held = false
  const start = x => {
    x.due = now() + x.left
    x.id = setTimeout(() => { all.delete(x); x.fn() }, x.left)
  }
  return {
    later(ms, fn) {
      const x = { fn, left: ms, due: now() + ms }
      all.add(x)
      if (!held) start(x)
    },
    hold(on) {
      if (on === held) return
      held = on
      if (on) all.forEach(x => { clearTimeout(x.id); x.left = Math.max(0, x.due - now()) })
      else [...all].sort((a, b) => a.left - b.left || a.due - b.due).forEach(start)
    },
    clear() { all.forEach(x => clearTimeout(x.id)); all.clear() },
  }
}

/**
 * Timers that hold still while the help or the quit question is open, and
 * end with the game. `later(ms, fn)` runs fn after ms of play;
 * `afterSpeech(fn, minMs, maxMs)` once Lumi is done talking, but not before
 * minMs (nor later than maxMs); `clear()` drops all.
 */
export function useLater() {
  const paused = usePaused()
  const [timers] = useState(() => pausableTimers())
  const waits = useRef(new Set())
  useLayoutEffect(() => { timers.hold(paused) }, [timers, paused])
  const clear = useCallback(() => {
    timers.clear()
    waits.current.forEach(stop => stop()); waits.current.clear()
  }, [timers])
  useEffect(() => clear, [clear])
  const later = timers.later
  const afterSpeech = useCallback((fn, minMs = 0, maxMs) => {
    const stop = afterNarration(() => { waits.current.delete(stop); later(0, fn) }, maxMs === undefined ? { minMs } : { minMs, maxMs })
    waits.current.add(stop)
  }, [later])
  return { later, afterSpeech, clear, paused }
}
