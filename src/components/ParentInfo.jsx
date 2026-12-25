import { motion } from 'framer-motion'
import { useFocusTrap } from '../hooks/useFocusTrap.js'
import { PxIcon } from './PixelUI.jsx'
import { tr } from '../lib/lang.js'
import { isNativeApp } from '../lib/platform.js'

// More for parents on pages of their own (scripts/info-pages.mjs, print/pages.mjs). Only in the
// browser: in the Android app nothing leads out of the app without the gate.
const MORE = isNativeApp() ? [] : [
  [tr('lern-app-fuer-kinder.html', 'en/learning-app-for-kids.html'), tr('Mehr über Tolubi', 'More about Tolubi')],
  [tr('druckvorlagen.html', 'en/printables.html'), tr('Zum Ausdrucken', 'Printables')],
].map(([file, words]) => [`${import.meta.env?.BASE_URL ?? './'}${file}`, words])

/**
 * "Für Eltern" on the welcome screen: what Tolubi is, in five short lines,
 * for the grown-up who sets it up. Opened by a small button, never by
 * itself (the child taps the big yellow one). No gate: it only informs,
 * there is nothing to change or buy here. Every sentence is true of the app
 * today (datenschutz.html, lib/fullVersion.js FREE_GAMES, ParentGate).
 */
export const PARENT_INFO = [
  tr('Tolubi ist eine Lern-App für Kinder bis 8 Jahre: Zahlen, Buchstaben, Denken, Gefühle und Malen in 24 Spielen.',
    'Tolubi is a learning app for children up to age 8: numbers, letters, thinking, feelings, and art in 24 games.'),
  tr('Tolubi erklärt jedes Spiel mit Stimme. So kommen auch Kinder zurecht, die noch nicht lesen.',
    'Tolubi explains every game out loud, so children who can’t read yet can play too.'),
  tr('Kein Konto, keine Werbung, kein Tracking. Alles, was Tolubi speichert, bleibt auf diesem Gerät.',
    'No account, no ads, no tracking. Everything Tolubi saves stays on this device.'),
  // (the English app does not sell on the web: the parent area says where)
  tr('Fünf Spiele sind kostenlos. Die Vollversion mit allen Spielen gibt es im Elternbereich.',
    'Five games are free. The parent area tells you how to get the full version with all the games.'),
  tr('Den Elternbereich öffnet ihr später über ⚙️ oben auf der Startseite, mit einer kleinen Aufgabe für Erwachsene.',
    'You can open the parent area later with ⚙️ at the top of the home screen, after a small task for adults.'),
]

export default function ParentInfo({ onClose }) {
  const ref = useFocusTrap(true, { onEscape: onClose })
  return (
    <div className="px-backdrop" onClick={onClose}>
      <motion.div ref={ref} initial={{ scale: 0.9, y: 16, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="px-panel" role="dialog" aria-modal="true" aria-label={tr('Für Eltern', 'For parents')} data-parent-info
        onClick={e => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 440, maxHeight: '92dvh', overflowY: 'auto', padding: '20px 20px 18px',
          display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="px-title" style={{ fontSize: 24, textAlign: 'center' }}>{tr('Für Eltern', 'For parents')}</div>
        <ul style={{ margin: 0, padding: '0 0 0 20px', display: 'flex', flexDirection: 'column', gap: 8,
          fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 16, lineHeight: 1.35, color: 'var(--px-ink)' }}>
          {PARENT_INFO.map(s => <li key={s}>{s}</li>)}
        </ul>
        {MORE.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 14px' }}>
          {MORE.map(([href, words]) => <a key={href} href={href} target="_blank" rel="noopener" style={{ padding: '6px 8px', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 16, color: 'var(--px-ink)' }}>{words}</a>)}
        </div>}
        <button className="px-btn px-btn--green px-btn--md" onClick={onClose} autoFocus style={{ alignSelf: 'center', gap: 8 }}>
          <PxIcon name="back" size={20} /> {tr('Verstanden', 'Got it')}
        </button>
      </motion.div>
    </div>
  )
}
