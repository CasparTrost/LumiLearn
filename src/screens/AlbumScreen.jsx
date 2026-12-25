import { useEffect } from 'react'
import { motion, useAnimationControls } from 'framer-motion'
import { useApp } from '../AppContext.jsx'
import { HudBar, PxIcon } from '../components/PixelUI.jsx'
import { journeyArt } from '../lib/assets.js'
import { STICKER_PAGES, STICKERS } from '../lib/stickers.js'
import { narrate, stopNarration } from '../narrator.js'
import { emojiSrc } from '../lib/emojiArt.jsx'
import { LINES, line } from '../lib/lumiLines.js'
import { tr } from '../lib/lang.js'

// Only Lumi's recordings speak (narrator.js RECORDED_ONLY): a text-only
// part was dropped, and the album never said a word. A sticker says its
// word (the recordings of the word games, woerter/ or wort/); the few
// without one stay silent until they are recorded.
const ALIAS = { 'langhals-dino': 'dino', 'drachen zum steigen': 'drachen' }
const wordKey = name => {
  const noun = name.replace(/^(ein|eine|an|a|the)\s+/, '').toLowerCase()
  const s = (ALIAS[noun] ?? noun).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/ /g, '-')
  return [`woerter/${s}`, `wort/${s}`].find(k => LINES[k]) ?? null
}
export const stickerVoice = name => { const k = wordKey(name); return k ? line(k) : null }
// The album's own two sentences are not recorded yet: silent until
// 'album/erklaerung' and 'album/leer' are in lib/lumiLines.js, then said
const ALBUM_TEXT = {
  'album/erklaerung': tr('Dein Sticker-Album! Immer wenn du alle Ideen von Tolubi gespielt hast, gibt es einen neuen Sticker.',
    "Your sticker album! Every time you play all of Tolubi's ideas, you get a new sticker."),
  'album/leer': tr('Dein Sticker-Album ist noch leer. Spiel alle Ideen von Tolubi, dann gibt es einen Sticker als Überraschung!',
    "Your sticker album is still empty. Play all of Tolubi's ideas, and you get a surprise sticker!"),
}
const albumLine = key => (LINES[key] ? line(key) : { text: ALBUM_TEXT[key] })

// One place in the album. A sticker squishes and says its word; an empty
// place wiggles, at every tap (it did so only at the first).
function Place({ got, onSay, children, ...rest }) {
  const move = useAnimationControls()
  return (
    <motion.button type="button" whileTap={got ? { scale: 0.9 } : undefined} animate={move}
      onClick={() => { if (got) onSay(); else move.start({ x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.4 } }) }} {...rest}>
      {children}
    </motion.button>
  )
}

/**
 * The sticker album: a day with all of Lumi's ideas played adds one (lib/stickers.js).
 * Empty places show the sticker's shadow — a little mystery what will come.
 * Tapping a sticker says what it is, a chance to name things together.
 */
export default function AlbumScreen() {
  const { state, dispatch } = useApp()
  const profile = state.profiles[state.activeProfileId]
  const owned = new Set(profile?.stickers ?? [])
  const home = () => { stopNarration(); dispatch({ type: 'NAVIGATE', payload: 'home' }) }
  useEffect(() => {
    narrate([albumLine(owned.size ? 'album/erklaerung' : 'album/leer')])
    return stopNarration
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
      <HudBar style={{ position: 'sticky', top: 0, zIndex: 10 }}>
        <button className="px-btn px-btn--wood px-btn--icon" onClick={home} aria-label={tr('Zur Startseite', 'To the home screen')}><PxIcon name="back" size={20} color="#fff" /></button>
        <img src={journeyArt('album.png')} alt="" style={{ width: 40, height: 40, imageRendering: 'pixelated' }} />
        <span className="px-title" style={{ flex: 1, fontSize: 'clamp(18px,3vw,28px)' }}>{tr('Mein Album', 'My album')}</span>
        <span className="px-chip" aria-label={tr(`${owned.size} von ${STICKERS.length} Stickern`, `${owned.size} of ${STICKERS.length} stickers`)} style={{ fontFamily: 'var(--font-heading)' }}>
          {owned.size} / {STICKERS.length}
        </span>
      </HudBar>
      <div style={{ padding: 'clamp(12px,3vw,32px)', display: 'grid', gap: 18, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', maxWidth: 1240, width: '100%', alignSelf: 'center' }}>
        {STICKER_PAGES.map(page => {
          const have = page.items.filter(([e]) => owned.has(e)).length
          return (
            <section key={page.id} className="px-panel" aria-label={page.title} style={{ padding: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 19, color: 'var(--px-ink)' }}>{page.title}</div>
                <div style={{ fontFamily: 'var(--font-heading)', fontSize: 15, color: 'var(--text-secondary)' }}>{have === page.items.length ? tr('⭐ voll!', '⭐ full!') : `${have} / ${page.items.length}`}</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(64px, 1fr))', gap: 8 }}>
                {page.items.map(([emoji, name]) => {
                  const got = owned.has(emoji)
                  return (
                    <Place key={emoji} got={got} onSay={() => narrate([stickerVoice(name)])}
                      aria-label={got ? name : tr('Noch nicht gefunden', 'Not found yet')}
                      style={{
                        aspectRatio: '1', borderRadius: 12, cursor: 'pointer', padding: 6,
                        border: got ? '3px solid var(--px-ink)' : '3px dashed rgba(42,27,61,0.3)',
                        background: got ? 'radial-gradient(circle, #fffbe8 0%, #ffe9a8 100%)' : 'rgba(42,27,61,0.05)',
                        boxShadow: got ? '0 3px 0 rgba(42,27,61,0.35)' : 'none',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                      <img src={emojiSrc(emoji)} alt="" draggable={false}
                        style={{ width: '82%', height: '82%', objectFit: 'contain', filter: got ? 'none' : 'brightness(0) opacity(0.16)' }} />
                    </Place>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
