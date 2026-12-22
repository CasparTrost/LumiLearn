import { MODULES, WORLDS } from '../modules.js'
import { mastery, daysBetween } from '../lib/learning.js'
import { todayStr } from '../AppContext.jsx'

// Parent area: what a child can already do, and what comes back for review
// when — read from the same data that plans the daily journey
// (lib/learning.js). Games not played yet share one line per world. And, on
// a page of its own (LearningWhy), why the app works the way it does.

const SMALL = { fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)' }
const LEVELS = ['Noch nicht gespielt', 'Angefangen', 'Wird sicher', 'Sicher']

function reviewText(p, today) {
  const due = p?.skill?.due
  if (!due) return null
  const d = daysBetween(today, due)
  return d <= 0 ? 'Wiederholung jetzt dran' : d === 1 ? 'Wiederholung morgen' : `Wiederholung in ${d} Tagen`
}

export const PRINCIPLES = [
  ['Tolubis Ideen statt Spiele-Wand',
    'Statt alle 24 Spiele gleichzeitig anzubieten, hat Tolubi jeden Tag ein paar Ideen: vier Spiele aus verschiedenen Bereichen und eine Bewegungspause, immer eine nach der anderen. Zu viel Auswahl überfordert kleine Kinder (Iyengar & Lepper 2000). Gemischte Bereiche festigen das Gelernte besser als lange Blöcke vom selben (Interleaving, Rohrer & Taylor 2007). Alle Spiele bleiben in ihren Welten frei wählbar.'],
  ['Spielen statt Abfragen',
    'Jedes Spiel ist eine kleine Geschichte mit einer Figur, die etwas will: Das Kind füttert, baut, sortiert und hilft, statt Antwortkarten anzutippen. Lernen, das aktiv, engagiert und bedeutsam ist, wirkt am besten (Hirsh-Pasek et al. 2015).'],
  ['Wiederholen, kurz bevor es vergessen wird',
    'Jedes Spiel ist eine Fähigkeit mit einem Wiederholungsplan (1, 2, 4, 7, 14, 30 Tage). Klappt es gut, kommt es später wieder, sonst früher. Abrufen im Abstand ist eine der am besten belegten Lernstrategien (Cepeda et al. 2006; Roediger & Karpicke 2006).'],
  ['Die richtige Schwierigkeit',
    'Am meisten lernt ein Kind, wenn es etwa vier von fünf Aufgaben schafft (Wilson et al. 2019; „Zone der nächsten Entwicklung“, Wygotski). Das nächste Level wird erst nach einer Runde mit mindestens 60 % auf Anhieb vorgeschlagen; nach zwei sehr schweren Runden schlägt Tolubi das leichtere Level vor.'],
  ['Mit einem Erfolg starten',
    'Der Tag beginnt mit einer Wiederholung, die sicher klappt. Erfolgserlebnisse stärken das Zutrauen, auch Schweres zu probieren (Selbstwirksamkeit, Bandura 1977).'],
  ['Anstrengung loben, nicht Talent',
    'Tolubi lobt, was das Kind getan hat („Gut überlegt!“, „Du hast nicht aufgegeben!“), nie, wie klug es ist. Prozess-Lob lässt Kinder nach Fehlern weitermachen; Lob für Klugheit macht sie vorsichtig (Mueller & Dweck 1998; Gunderson et al. 2013).'],
  ['Tolubi als Begleiter',
    'Tolubi reagiert in jedem Spiel auf jede Antwort. Kinder lernen mehr von Figuren, zu denen sie eine Beziehung aufbauen (Calvert et al. 2014). Dein Kind sucht sich aus, wie Tolubi aussieht; mit den Sternen kommen weitere Figuren und Sachen für Tolubis Kleiderschrank dazu. Diese Belohnungen kosten nichts und gehen nie verloren.'],
  ['Bewegung zwischendurch',
    'Kurze Bewegungspausen verbessern danach die Aufmerksamkeit (Mahar et al. 2006). Die Atemübung am Ende beruhigt wieder.'],
  ['Buchstaben mit dem Finger schreiben',
    'Buchstaben nachzuspuren verankert sie besser als nur Ansehen oder Tippen (Longcamp et al. 2005; James & Engelhardt 2012). Darum gibt es die Buchstaben-Spuren.'],
  ['Belohnung fürs Mitmachen, ein klares Ende',
    'Den Sticker gibt es, wenn alle Ideen des Tages gespielt sind, unabhängig von den Sternen: Belohnungen für Leistung können die Freude am Spiel selbst verdrängen (Deci, Koestner & Ryan 1999). Die Ideen haben ein Ende („Morgen hat Tolubi neue“), das macht das Aufhören leichter (Empfehlungen der American Academy of Pediatrics 2016).'],
]

export const TIPS = [
  'Spiel ab und zu mit und frag: „Wie hast du das herausgefunden?“ Gemeinsames Spielen und Darüber-Reden verstärkt den Lerneffekt (Joint Media Engagement, Takeuchi & Stevens 2011).',
  'Schau dir mit deinem Kind das Sticker-Album an: Was ist das? Wo lebt es? Welches Geräusch macht es?',
  'Greif Gelerntes im Alltag auf: Buchstaben auf Schildern suchen, beim Tischdecken zählen, Gefühle benennen.',
  'Tolubis Ideen für einen Tag genügen. 15 bis 20 Minuten sind für Kinder dieses Alters eine gute Menge.',
]

function Fold({ summary, children, ...rest }) {
  return (
    <details className="pa-fold pa-world" {...rest}>
      <summary className="pa-fold-summary">{summary}<span className="pa-chevron" aria-hidden="true">›</span></summary>
      <div className="pa-fold-body">{children}</div>
    </details>
  )
}

export default function LearningReport({ profile, stars = 0, mastered = 0 }) {
  const today = todayStr()
  const progress = profile?.progress ?? {}
  const journeys = (profile?.stickers ?? []).length
  const due = MODULES.filter(m => progress[m.id]?.skill?.due && progress[m.id].skill.due <= today)

  return (
    <>
      <div className="px-panel pa-card">
        <div className="pa-stats" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
          <div className="pa-stat"><span className="pa-stat-value">{stars}</span><span className="pa-stat-label">Sterne</span></div>
          <div className="pa-stat"><span className="pa-stat-value">{mastered} von {MODULES.length}</span><span className="pa-stat-label">gemeistert</span></div>
          <div className="pa-stat"><span className="pa-stat-value">{journeys}</span><span className="pa-stat-label">{journeys === 1 ? 'Tag' : 'Tage'} mit allen Ideen</span></div>
        </div>
        {due.length > 0 && <div className="pa-note">Heute zum Wiederholen: <strong>{due.map(m => m.title).join(', ')}</strong></div>}
      </div>
      <div className="pa-list">
        {WORLDS.map(w => {
          const mods = MODULES.filter(m => m.world === w.id)
          const played = mods.filter(m => mastery(progress[m.id]) > 0)
          const fresh = mods.filter(m => !played.includes(m))
          return (
            <Fold key={w.id} data-report-world={w.id}
              summary={<>
                <span className="pa-item-icon" aria-hidden="true">{w.emoji}</span>
                <span className="pa-item-label">{w.label}</span>
                <span className="pa-item-value">{played.length} von {mods.length} gespielt</span>
              </>}>
              {played.map(m => {
                const p = progress[m.id]
                const lv = mastery(p)
                const rev = reviewText(p, today)
                return (
                  <div key={m.id} className="pa-skill">
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span className="pa-game-title">{m.title}</span>
                      <span className="pa-game-sub">Level {p?.currentLevel ?? 1}{rev ? ` · ${rev}` : ''}</span>
                    </span>
                    <span className="pa-pill" data-level={lv}>{LEVELS[lv]}</span>
                  </div>
                )
              })}
              {fresh.length > 0 && <p style={{ ...SMALL, margin: '6px 0 0' }}>{LEVELS[0]}: {fresh.map(m => m.title).join(', ')}</p>}
            </Fold>
          )
        })}
      </div>
    </>
  )
}

export function LearningWhy() {
  return (
    <div className="pa-list">
      <Fold open summary={<span className="pa-item-label">Was du tun kannst</span>}>
        <ul style={{ ...SMALL, margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>
          {TIPS.map(t => <li key={t}>{t}</li>)}
        </ul>
      </Fold>
      {PRINCIPLES.map(([title, text]) => (
        <Fold key={title} summary={<span className="pa-item-label">{title}</span>}>
          <p style={{ ...SMALL, margin: 0 }}>{text}</p>
        </Fold>
      ))}
    </div>
  )
}
