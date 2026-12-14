import { motion } from 'framer-motion'
import TileArt from './TileArt.jsx'
import LumiFigure from './LumiFigure.jsx'
import { PxIcon } from './PixelUI.jsx'
import { useFocusTrap } from '../hooks/useFocusTrap.js'
import { asset } from '../lib/assets.js'
import { MODULE_BY_ID } from '../modules.js'

/**
 * A game of the full version, tapped in the free version. For the child
 * (most can't read): the game's picture with a padlock, Lumi beside it
 * (cheerful, not sad), Mama and Papa, "Frag Mama oder Papa" and the way
 * back. Nothing to buy, no price, no "full version", no voice that keeps
 * asking (there is no recorded line for it). The grown-ups find the rest
 * in the parent area, behind the parent gate (the small "⚙️ Für Eltern"
 * button in the corner, which opens it right at the full version).
 *
 * `flat`: a phone held sideways (the pictures beside the words).
 */
export default function LockedGame({ moduleId, onClose, onParents, flat }) {
  const mod = MODULE_BY_ID[moduleId]
  const ref = useFocusTrap(true, { onEscape: onClose })
  if (!mod) return null
  const pic = flat ? 70 : 84
  return (
    <div className="px-backdrop" onClick={onClose}>
      <motion.div ref={ref} initial={{ scale: 0.85, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        className="px-panel" role="alertdialog" aria-modal="true" aria-label={`${mod.title} ist noch zu. Frag Mama oder Papa.`}
        data-locked-game={moduleId} onClick={e => e.stopPropagation()}
        style={{
          position: 'relative', width: '100%', maxWidth: flat ? 640 : 420, maxHeight: '94dvh', overflowY: 'auto',
          padding: flat ? '14px 18px' : '22px 18px 18px', display: 'flex', flexDirection: flat ? 'row' : 'column',
          alignItems: 'center', gap: flat ? 20 : 14, textAlign: 'center',
        }}>
        {/* the game, closed, and Lumi beside it */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 6, flexShrink: 0 }}>
          <LumiFigure mood="think" size={flat ? 96 : 112} />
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

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: flat ? 8 : 12, minWidth: 0 }}>
          {/* Mama and Papa: the words for those who can't read them */}
          <div aria-hidden="true" style={{ display: 'flex', alignItems: 'flex-end', height: flat ? 78 : 96 }}>
            {['mama', 'papa'].map(who => (
              <img key={who} src={asset(`sprites/emoji/custom/mensch-${who}.webp`)} alt="" draggable={false}
                style={{ height: '100%', width: (flat ? 78 : 96) * 0.5, objectFit: 'cover' }} />
            ))}
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: flat ? 24 : 27, fontWeight: 700, color: 'var(--px-ink)', lineHeight: 1.15 }}>
            Frag Mama oder Papa
          </div>
          <button className="px-btn px-btn--green px-btn--lg" onClick={onClose} autoFocus
            style={{ width: flat ? 'auto' : '100%', gap: 10 }}>
            <PxIcon name="back" size={22} /> Zurück
          </button>
        </div>

        {/* for the grown-ups: a small labelled button to the parent area (its gate first), which opens
            right where the game can be unlocked; the child sees only "Für Eltern" */}
        <button className="px-btn px-btn--wood px-btn--sm" onClick={onParents} aria-label="Für Eltern: Elternbereich öffnen"
          data-locked-parents
          style={{ position: 'absolute', top: 8, right: 8, minHeight: 40, fontSize: 14, gap: 6, padding: '0 12px' }}>
          ⚙️ Für Eltern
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
