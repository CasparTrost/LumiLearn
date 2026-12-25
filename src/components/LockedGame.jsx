import { useEffect } from 'react'
import { motion } from 'framer-motion'
import TileArt from './TileArt.jsx'
import LumiFigure from './LumiFigure.jsx'
import { PxIcon } from './PixelUI.jsx'
import { useFocusTrap } from '../hooks/useFocusTrap.js'
import { MODULE_BY_ID } from '../modules.js'
import { narrate, stopNarration } from '../narrator.js'
import { LINES, line } from '../lib/lumiLines.js'
import { tr } from '../lib/lang.js'

// Lumi says why nothing starts. Not recorded yet: the narrator speaks only
// Lumi's recordings, so this stays silent until 'menue/spiel-schlaeft' is
// recorded and added to lib/lumiLines.js, and is then said by itself (as
// the Mal-Atelier's unrecorded sentences).
const ASLEEP = 'menue/spiel-schlaeft'
const SAY_ASLEEP = LINES[ASLEEP] ? line(ASLEEP) : { text: tr('Dieses Spiel schläft noch. Komm, wir spielen ein anderes!', "This game is still asleep. Come on, let's play another one!") }

/**
 * A game of the full version, tapped in the free version. For the child
 * (most can't read): the game's picture with a padlock, Lumi asleep beside
 * it, "Dieses Spiel schläft noch" and one big button into a game of the
 * same world that can be played. It used to show Mama and Papa and "Frag
 * Mama oder Papa": that sent the child to its parents to get the paid
 * games (UWG Anhang Nr. 28 forbids urging children to that). Nothing to
 * buy, no price, no "full version". The grown-ups find the rest in the
 * parent area, behind the parent gate (the small "⚙️ Für Eltern" button in
 * the corner, which opens it right at the full version).
 *
 * `alt`: the module to play instead (a free game of the same world), or none.
 * `flat`: a phone held sideways (the pictures beside the words).
 */
export default function LockedGame({ moduleId, alt, onPlayAlt, onClose, onParents, flat }) {
  const mod = MODULE_BY_ID[moduleId]
  const ref = useFocusTrap(true, { onEscape: onClose })
  useEffect(() => {
    const t = setTimeout(() => narrate([SAY_ASLEEP]), 300)
    return () => { clearTimeout(t); stopNarration() }
  }, [moduleId])
  if (!mod) return null
  const pic = flat ? 70 : 84
  return (
    <div className="px-backdrop" onClick={onClose}>
      <motion.div ref={ref} initial={{ scale: 0.85, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        className="px-panel" role="alertdialog" aria-modal="true" aria-label={tr(`${mod.title} schläft noch.`, `${mod.title} is still asleep.`)}
        data-locked-game={moduleId} onClick={e => e.stopPropagation()}
        style={{
          position: 'relative', width: '100%', maxWidth: flat ? 640 : 420, maxHeight: '94dvh', overflowY: 'auto',
          // upright, room at the top for "Für Eltern" (it covered the game's picture)
          padding: flat ? '14px 18px' : '56px 18px 18px', display: 'flex', flexDirection: flat ? 'row' : 'column',
          alignItems: 'center', gap: flat ? 20 : 14, textAlign: 'center',
        }}>
        {/* the game, closed, and Lumi asleep beside it (a tap says it again) */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 6, flexShrink: 0 }}>
          <button type="button" onClick={() => narrate([SAY_ASLEEP])} aria-label={tr('Nochmal hören', 'Hear it again')}
            style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', lineHeight: 0 }}>
            <LumiFigure mood="sleep" size={flat ? 96 : 112} />
          </button>
          <div style={{ position: 'relative', marginBottom: 8 }}>
            <div style={{
              width: pic, height: pic, borderRadius: '50%',
              background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.55), transparent 55%), ${mod.color}`,
              border: '3px solid var(--px-ink)', boxShadow: 'inset 0 -5px 0 rgba(0,0,0,0.16)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', filter: 'saturate(0.55)',
            }}>
              <TileArt mod={mod} size={Math.round(pic * 0.68)} bare />
            </div>
            <LockBadge size={flat ? 40 : 46} style={{ position: 'absolute', right: -10, bottom: -8 }} />
          </div>
        </div>

        {/* sideways it keeps clear of "Für Eltern" in the corner */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: flat ? 8 : 12, minWidth: 0, width: flat ? undefined : '100%', paddingTop: flat ? 36 : 0 }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: flat ? 24 : 'clamp(22px, 7vw, 27px)', fontWeight: 700, color: 'var(--px-ink)', lineHeight: 1.15 }}>
            {tr('Dieses Spiel schläft noch', 'This game is still asleep')}
          </div>
          {/* the one big way on: a game of the same world that is awake */}
          {alt ? (
            <button className="px-btn px-btn--green px-btn--lg" onClick={onPlayAlt} autoFocus
              aria-label={tr(`${alt.title} spielen`, `Play ${alt.title}`)} style={{ width: flat ? 'auto' : '100%', gap: 10, whiteSpace: 'normal', padding: '10px 12px' }}>
              {/* the picture tells a child who can't read which game it is: it
                  never shrinks (beside a long name on a phone it was gone) */}
              <span style={{ flexShrink: 0, display: 'flex' }}><TileArt mod={alt} size={40} bare /></span>
              <span style={{ flexShrink: 0, display: 'flex' }}><PxIcon name="play" size={22} /></span> {alt.title}
            </button>
          ) : null}
          <button className={`px-btn ${alt ? 'px-btn--parch px-btn--md' : 'px-btn--green px-btn--lg'}`} onClick={onClose} autoFocus={!alt}
            style={{ width: flat || alt ? 'auto' : '100%', gap: 10 }}>
            <PxIcon name="back" size={22} /> {tr('Zurück', 'Back')}
          </button>
        </div>

        {/* for the grown-ups: a small labelled button to the parent area (its gate first), which opens
            right where the game can be unlocked; the child sees only "Für Eltern" */}
        <button className="px-btn px-btn--wood px-btn--sm" onClick={onParents} aria-label={tr('Für Eltern: Elternbereich öffnen', 'For parents: open the parent area')}
          data-locked-parents
          style={{ position: 'absolute', top: 8, right: 8, minHeight: 40, fontSize: 14, gap: 6, padding: '0 12px' }}>
          {tr('⚙️ Für Eltern', '⚙️ For parents')}
        </button>
      </motion.div>
    </div>
  )
}

/** The padlock on a locked game: a small round parchment badge. */
export function LockBadge({ size = 30, style }) {
  return (
    <span aria-hidden="true" data-lock-badge style={{
      width: size, height: size, borderRadius: '50%', background: 'var(--px-parch-light)',
      border: `${size >= 36 ? 3 : 2}px solid var(--px-ink)`, boxShadow: '0 2px 0 rgba(42,27,61,0.35)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', ...style,
    }}>
      <PxIcon name="lock" size={Math.round(size * 0.5)} color="var(--px-ink)" />
    </span>
  )
}
