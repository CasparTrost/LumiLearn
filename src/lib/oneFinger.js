import { useCallback, useEffect, useRef } from 'react'

/**
 * One finger carries one thing. A child holds the phone with a thumb on the
 * glass: the second touch took the drag over, and the first thing was
 * swapped, dropped or left lying on the screen.
 *
 *   const mine = useOneFinger()
 *   onPointerDown: if (!mine(e)) return    // another finger is carrying
 *
 * The hold ends when that finger lifts, wherever that is (also when the
 * carried thing is gone from the page by then). A first finger is always let
 * in (isPrimary: nothing else touches the glass), so a lift that was never
 * reported cannot lock a game.
 */
export function useOneFinger() {
  const held = useRef(null)
  useEffect(() => {
    const off = e => { if (held.current === e.pointerId) held.current = null }
    window.addEventListener('pointerup', off, true)
    window.addEventListener('pointercancel', off, true)
    return () => { window.removeEventListener('pointerup', off, true); window.removeEventListener('pointercancel', off, true) }
  }, [])
  return useCallback(e => {
    if (held.current != null && held.current !== e.pointerId && !e.isPrimary) return false
    held.current = e.pointerId
    return true
  }, [])
}
