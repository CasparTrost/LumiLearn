import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { useApp } from '../AppContext.jsx'
import { useFocusTrap } from '../hooks/useFocusTrap.js'
import { asset } from '../lib/assets.js'
import { tr } from '../lib/lang.js'
import { onNarrationChange } from '../narrator.js'
import { useStoredState } from '../hooks/safeStorage.js'

const DUCK       = 0.35   // so leise wird die Musik, während geredet wird
const RELEASE_MS = 800    // so lange bleibt sie unten, bevor sie wieder hochfährt

const LS_ENABLED = 'lumi_music_enabled'
const LS_VOLUME  = 'lumi_music_volume'

// The pieces of background music (public/music/)
export const TRACKS = ['music/background.mp3', 'music/marimba.mp3', 'music/spieluhr.mp3', 'music/gitarre.mp3']
/** The piece after `current`: any other one, by chance (the first: any). */
export function nextTrack(current, count, rnd = Math.random) {
  if (count <= 1) return 0
  const others = Array.from({ length: count }, (_, i) => i).filter(i => i !== current)
  return others[Math.floor(rnd() * others.length)]
}

const MusicContext = createContext({ enabled: false, setEnabled() {}, volume: 0.15, setVolume() {} })
export const useMusic = () => useContext(MusicContext)

/**
 * The background music, once for the whole app.
 *
 * Settings are read through safeStorage: with storage blocked the unguarded
 * read used to throw while rendering and the app stayed white.
 *
 * The file is only fetched when the music is on and the child has touched
 * the screen once (browsers do not play sound before that anyway). It used
 * to be created right away with the default preload, so every first visit
 * downloaded it, even with the music switched off.
 */
export function MusicProvider({ children }) {
  const [enabled, setEnabled] = useStoredState(LS_ENABLED, true, v => v === 'true')   // default on
  const [volume, setVolume]   = useStoredState(LS_VOLUME, 0.15, parseFloat)            // default quiet
  const audioRef  = useRef(null)
  // Musik und Lumis Stimme liefen gleich laut übereinander. Solange geredet
  // wird, geht die Musik in den Hintergrund.
  //
  // Der erste Anlauf schaltete hart um, sobald eine Ansage begann oder endete.
  // Beim Mitzählen in "Zahlen entdecken" ist das ein Ton pro Antippen — die
  // Musik sprang dann im Sekundentakt hoch und runter, teils zweimal in
  // derselben Millisekunde. Deshalb jetzt: weich überblenden, und nach dem
  // Ende erst nach einer Nachlaufzeit wieder hochfahren. Folgt die nächste
  // Ansage innerhalb dieser Zeit, bleibt die Musik unten und es pumpt nicht.
  const duckingRef = useRef(false)
  const releaseRef = useRef(null)
  const fadeRef    = useRef(null)
  const volumeRef  = useRef(volume)
  volumeRef.current = volume

  // Several pieces, one after the other: a single one on a loop wore thin.
  // Each visit starts with another piece; none comes twice in a row.
  const trackRef = useRef(-1)
  const getAudio = () => {
    if (!audioRef.current) {
      const audio = new Audio()
      audio.preload = 'none'
      audio.loop    = TRACKS.length === 1
      audio.volume  = volumeRef.current * (duckingRef.current ? DUCK : 1)
      trackRef.current = nextTrack(-1, TRACKS.length)
      audio.src     = asset(TRACKS[trackRef.current])
      audio.addEventListener('ended', () => {
        trackRef.current = nextTrack(trackRef.current, TRACKS.length)
        audio.src = asset(TRACKS[trackRef.current])
        audio.play().catch(() => {})
      })
      audioRef.current = audio
    }
    return audioRef.current
  }

  useEffect(() => () => {
    const audio = audioRef.current
    if (audio) { audio.pause(); audio.src = '' }
  }, [])

  // Play or pause; while off, nothing is loaded at all
  useEffect(() => {
    if (!enabled) { audioRef.current?.pause(); return }
    const start = () => { getAudio().play().catch(() => {}) }
    if (navigator.userActivation?.hasBeenActive) { start(); return }
    // Browsers block sound until the first touch; load and start then
    window.addEventListener('pointerdown', start, { once: true })
    return () => window.removeEventListener('pointerdown', start)
  }, [enabled])  

  const fadeTo = (target, ms = 280) => {
    const audio = audioRef.current
    if (!audio) return
    cancelAnimationFrame(fadeRef.current)
    const from = audio.volume
    const t0 = performance.now()
    const step = () => {
      const p = Math.min(1, (performance.now() - t0) / ms)
      audio.volume = Math.max(0, Math.min(1, from + (target - from) * p))
      if (p < 1) fadeRef.current = requestAnimationFrame(step)
    }
    step()
  }

  // Duck the music while something is being narrated
  useEffect(() => {
    const off = onNarrationChange(active => {
      clearTimeout(releaseRef.current)
      if (active) {
        duckingRef.current = true
        fadeTo(volume * DUCK)
      } else {
        releaseRef.current = setTimeout(() => {
          duckingRef.current = false
          fadeTo(volume)
        }, RELEASE_MS)
      }
    })
    return () => { off(); clearTimeout(releaseRef.current); cancelAnimationFrame(fadeRef.current) }
   
  }, [volume])

  // Sync volume
  useEffect(() => {
    const audio = audioRef.current
    if (audio) audio.volume = volume * (duckingRef.current ? DUCK : 1)
  }, [volume])

  return (
    <MusicContext.Provider value={{ enabled, setEnabled, volume, setVolume }}>
      {children}
    </MusicContext.Provider>
  )
}

// The ranges match the parent area: music up to 0.5 (it is a background),
// Tolubi's voice never below 0.2, since children who cannot read need it.
export const MUSIC_RANGE = [0, 0.5]
export const VOICE_RANGE = [0.2, 1]

const SLIDER = { flex: 1, minWidth: 0, height: 44, accentColor: 'var(--px-wood)' }
const LABEL  = { fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 16, color: 'var(--px-ink)', minWidth: 74 }

/** The little panel under the music button: music on/off, how loud the music, how loud Tolubi. */
function SoundPanel({ anchor, onClose }) {
  const { enabled, setEnabled, volume, setVolume } = useMusic()
  const app = useApp()
  const voice = app?.state?.settings?.voiceVolume ?? 1
  const ref = useFocusTrap(true, { onEscape: onClose })
  // below the button, kept on screen
  const r = anchor?.getBoundingClientRect()
  const W = Math.min(320, window.innerWidth - 16)
  const left = r ? Math.max(8, Math.min(window.innerWidth - W - 8, r.right - W)) : window.innerWidth - W - 8
  const top = r ? r.bottom + 8 : 64
  return createPortal(
    <div onClick={onClose} data-window style={{ position: 'fixed', inset: 0, zIndex: 400 }}>
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={tr('Lautstärke', 'Volume')} data-sound-panel
        initial={{ scale: 0.9, y: -8, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 26 }}
        className="px-panel" onClick={e => e.stopPropagation()}
        style={{ position: 'absolute', top, left, width: W, padding: '14px 14px 12px', display: 'flex', flexDirection: 'column', gap: 10, transformOrigin: 'top right' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={LABEL}>{tr('🎵 Musik', '🎵 Music')}</span>
          <input type="range" min={MUSIC_RANGE[0]} max={MUSIC_RANGE[1]} step={0.01} value={enabled ? volume : 0}
            aria-label={tr('Lautstärke der Musik', 'Music volume')} style={SLIDER}
            onChange={e => {
              const v = parseFloat(e.target.value)
              setVolume(v)
              if (v > 0 && !enabled) setEnabled(true)
              if (v === 0 && enabled) setEnabled(false)
            }} />
          <button className={`px-btn px-btn--icon ${enabled ? 'px-btn--parch' : 'px-btn--purple'}`} data-music-mute
            onClick={() => { if (!enabled && volume === 0) setVolume(0.15); setEnabled(!enabled) }}
            aria-pressed={!enabled} aria-label={enabled ? tr('Musik ausschalten', 'Turn the music off') : tr('Musik einschalten', 'Turn the music on')}
            title={enabled ? tr('Musik ausschalten', 'Turn the music off') : tr('Musik einschalten', 'Turn the music on')}
            style={{ width: 44, height: 44, fontSize: 20, flexShrink: 0 }}>
            {enabled ? '🔇' : '🎵'}
          </button>
        </div>
        {app?.dispatch && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* i18n-ok: the name is the same in both languages */}
            <span style={LABEL}>🗣️ Tolubi</span>
            <input type="range" min={VOICE_RANGE[0]} max={VOICE_RANGE[1]} step={0.05} value={voice}
              aria-label={tr('Lautstärke von Tolubis Stimme', "Volume of Tolubi's voice")} style={SLIDER}
              onChange={e => app.dispatch({ type: 'SET_SETTING', payload: { voiceVolume: parseFloat(e.target.value) } })} />
            <span style={{ width: 44, flexShrink: 0 }} />
          </div>
        )}
      </motion.div>
    </div>,
    document.body,
  )
}

/**
 * The music button. It sits in the HUD bar next to "?" (or in the corner of
 * screens without one): fixed at the bottom right it covered paint buckets,
 * "Fertig" buttons and memo cards. A tap no longer switches the music off at
 * once: it opens a small panel with a mute button and two sliders, one for the
 * music and one for Tolubi's voice (the same settings as in the parent area).
 */
export default function MusicButton({ style }) {
  const { enabled } = useMusic()
  const [open, setOpen] = useState(false)
  const btnRef = useRef(null)
  return (
    <>
      <button ref={btnRef}
        className={`px-btn px-btn--icon ${enabled ? 'px-btn--purple' : 'px-btn--parch'}`}
        onClick={() => setOpen(o => !o)}
        title={tr('Lautstärke', 'Volume')} aria-label={tr('Lautstärke', 'Volume')} aria-haspopup="dialog" aria-expanded={open}
        data-music-button
        style={{ fontSize: 22, flexShrink: 0, ...style }}
      >
        <motion.span
          key={enabled ? 'on' : 'off'}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 18 }}
        >
          {enabled ? '🎵' : '🔇'}
        </motion.span>
      </button>
      {open && <SoundPanel anchor={btnRef.current} onClose={() => setOpen(false)} />}
    </>
  )
}
