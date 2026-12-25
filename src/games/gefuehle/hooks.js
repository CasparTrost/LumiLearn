import { useLayoutEffect, useState } from 'react'

/** The room an element has, in its own (unscaled) pixels. */
export function useSize(ref) {
  const [size, setSize] = useState(null)
  useLayoutEffect(() => {
    const el = ref.current
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight
      if (w && h) setSize(s => (s && s.w === w && s.h === h ? s : { w, h }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return size
}

/**
 * The middle of `el` in the coordinates of `root`. The game screen scales
 * its games to fit (FitBox), so what the browser measures on screen has to
 * be divided by that scale again.
 */
export function pointIn(root, el) {
  const r = root.getBoundingClientRect(), b = el.getBoundingClientRect()
  const k = r.width / (root.offsetWidth || r.width) || 1
  return { x: (b.left + b.width / 2 - r.left) / k, y: (b.top + b.height / 2 - r.top) / k, w: b.width / k }
}
