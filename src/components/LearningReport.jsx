import { MODULES, WORLDS } from '../modules.js'
import { mastery, daysBetween } from '../lib/learning.js'
import { todayStr } from '../AppContext.jsx'
import { tr } from '../lib/lang.js'

// Parent area: what a child can already do, and what comes back for review
// when — read from the same data that plans the daily journey
// (lib/learning.js). Games not played yet share one line per world. And, on
// a page of its own (LearningWhy), why the app works the way it does.

const SMALL = { fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)' }
const LEVELS = [tr('Noch nicht gespielt', 'Not played yet'), tr('Angefangen', 'Started'), tr('Wird sicher', 'Getting there'), tr('Sicher', 'Confident')]

function reviewText(p, today) {
  const due = p?.skill?.due
  if (!due) return null
  const d = daysBetween(today, due)
  return d <= 0 ? tr('Wiederholung jetzt dran', 'Review due now') : d === 1 ? tr('Wiederholung morgen', 'Review tomorrow')
    : tr(`Wiederholung in ${d} Tagen`, `Review in ${d} days`)
}

export const PRINCIPLES = [
  [tr('Tolubis Ideen statt Spiele-Wand', 'Tolubi’s ideas instead of a wall of games'),
    tr('Statt alle 24 Spiele gleichzeitig anzubieten, hat Tolubi jeden Tag ein paar Ideen: vier Spiele aus verschiedenen Bereichen und eine Bewegungspause, immer eine nach der anderen. Zu viel Auswahl überfordert kleine Kinder (Iyengar & Lepper 2000). Gemischte Bereiche festigen das Gelernte besser als lange Blöcke vom selben (Interleaving, Rohrer & Taylor 2007). Alle Spiele bleiben in ihren Welten frei wählbar.',
      'Instead of offering all 24 games at once, Tolubi has a few ideas every day: four games from different areas and a movement break, always one after another. Too much choice can be overwhelming (Iyengar & Lepper 2000). Mixing different areas helps learning stick better than long blocks of the same thing (interleaving, Rohrer & Taylor 2007). Your child can still choose any game in its world.')],
  [tr('Spielen statt Abfragen', 'Playing instead of quizzing'),
    tr('Jedes Spiel ist eine kleine Geschichte mit einer Figur, die etwas will: Das Kind füttert, baut, sortiert und hilft, statt Antwortkarten anzutippen. Lernen, das aktiv, engagiert und bedeutsam ist, wirkt am besten (Hirsh-Pasek et al. 2015).',
      'Every game is a little story about a character who wants something. Your child feeds, builds, sorts, and helps instead of tapping answer cards. Learning works best when it is active, engaged, and meaningful (Hirsh-Pasek et al. 2015).')],
  [tr('Wiederholen, kurz bevor es vergessen wird', 'Reviewing just before it is forgotten'),
    tr('Jedes Spiel ist eine Fähigkeit mit einem Wiederholungsplan (1, 2, 4, 7, 14, 30 Tage). Klappt es gut, kommt es später wieder, sonst früher. Abrufen im Abstand ist eine der am besten belegten Lernstrategien (Cepeda et al. 2006; Roediger & Karpicke 2006).',
      'Every game is a skill with a review schedule (1, 2, 4, 7, 14, 30 days). If it goes well, the game comes back later, otherwise sooner. Recalling something at growing intervals is one of the best-supported learning strategies (Cepeda et al. 2006; Roediger & Karpicke 2006).')],
  [tr('Die richtige Schwierigkeit', 'The right difficulty'),
    tr('Am meisten lernt ein Kind, wenn es etwa vier von fünf Aufgaben schafft (Wilson et al. 2019; „Zone der nächsten Entwicklung“, Wygotski). Das nächste Level wird erst nach einer Runde mit mindestens 60 % auf Anhieb vorgeschlagen; nach zwei sehr schweren Runden schlägt Tolubi das leichtere Level vor.',
      'Children learn the most when they get about four out of five tasks right (Wilson et al. 2019; “zone of proximal development,” Vygotsky). Tolubi suggests the next level only after a round with at least 60% right on the first try. After two very hard rounds, Tolubi suggests the easier level.')],
  [tr('Mit einem Erfolg starten', 'Starting with a success'),
    tr('Der Tag beginnt mit einer Wiederholung, die sicher klappt. Erfolgserlebnisse stärken das Zutrauen, auch Schweres zu probieren (Selbstwirksamkeit, Bandura 1977).',
      'The day begins with a review that should go well. Success gives children the confidence to try hard things too (self-efficacy, Bandura 1977).')],
  [tr('Anstrengung loben, nicht Talent', 'Praising effort, not talent'),
    tr('Tolubi lobt, was das Kind getan hat („Gut überlegt!“, „Du hast nicht aufgegeben!“), nie, wie klug es ist. Prozess-Lob lässt Kinder nach Fehlern weitermachen; Lob für Klugheit macht sie vorsichtig (Mueller & Dweck 1998; Gunderson et al. 2013).',
      'Tolubi praises what your child has done (“Good thinking!”, “You didn’t give up.”), never how smart your child is. Praise for the effort helps children keep going after mistakes. Praise for being smart makes them cautious (Mueller & Dweck 1998; Gunderson et al. 2013).')],
  [tr('Tolubi als Begleiter', 'Tolubi as a companion'),
    tr('Tolubi reagiert in jedem Spiel auf jede Antwort. Kinder lernen mehr von Figuren, zu denen sie eine Beziehung aufbauen (Calvert et al. 2014). Dein Kind sucht sich aus, wie Tolubi aussieht; mit den Sternen kommen weitere Figuren und Sachen für Tolubis Kleiderschrank dazu. Diese Belohnungen kosten nichts und gehen nie verloren.',
      'Tolubi reacts to every answer in every game. Children learn more from characters they have a bond with (Calvert et al. 2014). Your child chooses what Tolubi looks like, and stars bring more characters and things for Tolubi’s wardrobe. These rewards cost nothing and are never lost.')],
  [tr('Bewegung zwischendurch', 'Movement in between'),
    tr('Kurze Bewegungspausen verbessern danach die Aufmerksamkeit (Mahar et al. 2006). Die Atemübung am Ende beruhigt wieder.',
      'Short movement breaks improve attention afterward (Mahar et al. 2006). The breathing exercise at the end helps your child calm down again.')],
  [tr('Buchstaben mit dem Finger schreiben', 'Writing letters with a finger'),
    tr('Buchstaben nachzuspuren verankert sie besser als nur Ansehen oder Tippen (Longcamp et al. 2005; James & Engelhardt 2012). Darum gibt es die Buchstaben-Spuren.',
      'Tracing letters helps children remember them better than just looking or typing (Longcamp et al. 2005; James & Engelhardt 2012). That is why Tolubi has Letter Trails.')],
  [tr('Belohnung fürs Mitmachen, ein klares Ende', 'A reward for joining in, a clear end'),
    tr('Den Sticker gibt es, wenn alle Ideen des Tages gespielt sind, unabhängig von den Sternen: Belohnungen für Leistung können die Freude am Spiel selbst verdrängen (Deci, Koestner & Ryan 1999). Die Ideen haben ein Ende („Morgen hat Tolubi neue“), das macht das Aufhören leichter (Empfehlungen der American Academy of Pediatrics 2016).',
      'Your child gets the sticker once all of the day’s ideas have been played, no matter how many stars there were: rewards for performance can crowd out the joy of the game itself (Deci, Koestner & Ryan 1999). The ideas come to an end (“Tolubi will have new ones tomorrow”), and that makes it easier to stop (recommendations of the American Academy of Pediatrics 2016).')],
]

export const TIPS = [
  tr('Spiel ab und zu mit und frag: „Wie hast du das herausgefunden?“ Gemeinsames Spielen und Darüber-Reden verstärkt den Lerneffekt (Joint Media Engagement, Takeuchi & Stevens 2011).',
    'Play along now and then and ask, “How did you figure that out?” Playing together and talking about it strengthens the learning (joint media engagement, Takeuchi & Stevens 2011).'),
  tr('Schau dir mit deinem Kind das Sticker-Album an: Was ist das? Wo lebt es? Welches Geräusch macht es?',
    'Look at the sticker album with your child: What is that? Where does it live? What sound does it make?'),
  tr('Greif Gelerntes im Alltag auf: Buchstaben auf Schildern suchen, beim Tischdecken zählen, Gefühle benennen.',
    'Bring what your child has learned into everyday life: look for letters on signs, count while setting the table, name feelings.'),
  tr('Tolubis Ideen für einen Tag genügen. 15 bis 20 Minuten sind für Kinder dieses Alters eine gute Menge.',
    'Tolubi’s ideas for one day are enough. For children this age, 15 to 20 minutes is a good amount.'),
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
          <div className="pa-stat"><span className="pa-stat-value">{stars}</span><span className="pa-stat-label">{tr('Sterne', stars === 1 ? 'star' : 'stars')}</span></div>
          <div className="pa-stat"><span className="pa-stat-value">{tr(`${mastered} von ${MODULES.length}`, `${mastered} of ${MODULES.length}`)}</span><span className="pa-stat-label">{tr('gemeistert', 'mastered')}</span></div>
          <div className="pa-stat"><span className="pa-stat-value">{journeys}</span><span className="pa-stat-label">{journeys === 1 ? tr('Tag mit allen Ideen', 'day with all ideas') : tr('Tage mit allen Ideen', 'days with all ideas')}</span></div>
        </div>
        {due.length > 0 && <div className="pa-note">{tr('Heute zum Wiederholen:', 'To review today:')} <strong>{due.map(m => m.title).join(', ')}</strong></div>}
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
                <span className="pa-item-value">{tr(`${played.length} von ${mods.length} gespielt`, `${played.length} of ${mods.length} played`)}</span>
              </>}>
              {played.map(m => {
                const p = progress[m.id]
                const lv = mastery(p)
                const rev = reviewText(p, today)
                return (
                  <div key={m.id} className="pa-skill">
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span className="pa-game-title">{m.title}</span>
                      {/* i18n-ok: "Level" is the same word in English */}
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
      <Fold open summary={<span className="pa-item-label">{tr('Was du tun kannst', 'What you can do')}</span>}>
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
