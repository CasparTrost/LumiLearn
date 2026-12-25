import { useLayoutEffect, useState } from 'react'

/**
 * The room the stage has, in its own pixels, and the scale it is shown at
 * (the game screen scales games to fit: what is 64 pixels here may be 40 on
 * the glass).
 */
export function useStage(ref) {
  const [size, setSize] = useState(null)
  useLayoutEffect(() => {
    const el = ref.current
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight
      if (!w || !h) return
      const scale = Math.round((el.getBoundingClientRect().width / w) * 100) / 100 || 1
      setSize(s => (s && s.w === w && s.h === h && s.scale === scale ? s : { w, h, scale }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure) }
  }, [ref])
  return size
}
