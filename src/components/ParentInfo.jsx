import { motion } from 'framer-motion'
import { useFocusTrap } from '../hooks/useFocusTrap.js'
import { PxIcon } from './PixelUI.jsx'

/**
 * "Für Eltern" on the welcome screen: what Tolubi is, in five short lines,
 * for the grown-up who sets it up. Opened by a small button, never by
 * itself (the child taps the big yellow one). No gate: it only informs,
 * there is nothing to change or buy here. Every sentence is true of the app
 * today (datenschutz.html, lib/fullVersion.js FREE_GAMES, ParentGate).
 */
export const PARENT_INFO = [
  'Tolubi ist eine Lern-App für Kinder bis 8 Jahre: Zahlen, Buchstaben, Denken, Gefühle und Malen in 24 Spielen.',
  'Tolubi erklärt jedes Spiel mit Stimme. So kommen auch Kinder zurecht, die noch nicht lesen.',
  'Kein Konto, keine Werbung, kein Tracking. Alles, was Tolubi speichert, bleibt auf diesem Gerät.',
  'Fünf Spiele sind kostenlos. Die Vollversion mit allen Spielen gibt es im Elternbereich.',
  'Den Elternbereich öffnet ihr später über ⚙️ oben auf der Startseite, mit einer kleinen Aufgabe für Erwachsene.',
]

export default function ParentInfo({ onClose }) {
  const ref = useFocusTrap(true, { onEscape: onClose })
  return (
    <div className="px-backdrop" onClick={onClose}>
      <motion.div ref={ref} initial={{ scale: 0.9, y: 16, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="px-panel" role="dialog" aria-modal="true" aria-label="Für Eltern" data-parent-info
        onClick={e => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 440, maxHeight: '92dvh', overflowY: 'auto', padding: '20px 20px 18px',
          display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="px-title" style={{ fontSize: 24, textAlign: 'center' }}>Für Eltern</div>
        <ul style={{ margin: 0, padding: '0 0 0 20px', display: 'flex', flexDirection: 'column', gap: 8,
          fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 16, lineHeight: 1.35, color: 'var(--px-ink)' }}>
          {PARENT_INFO.map(s => <li key={s}>{s}</li>)}
        </ul>
        <button className="px-btn px-btn--green px-btn--md" onClick={onClose} autoFocus style={{ alignSelf: 'center', gap: 8 }}>
          <PxIcon name="back" size={20} /> Verstanden
        </button>
      </motion.div>
    </div>
  )
}
