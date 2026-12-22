import { playableOnly } from './lib/fullVersion.js'
import { EN } from './lib/lang.js'
import { LINES } from './lib/lumiLines.js'

// The games, in one place.
//
// Names, pictures and colours were kept in four lists (HomeScreen,
// GameScreen, ParentScreen, InfoButton) and had drifted apart: the parent
// area called "Zahlenland" "Zahlen-Markt" and "Memo-Welt" "Wörter-Quiz".
// Every screen now reads them from here.
//
//   world   the theme world a game belongs to on the home screen
//   scene   the moving backdrop behind the game (components/play/Scene.jsx)
//   minAge  from which age the game is a good first choice; younger
//           children can still play it, it is only not recommended
//   say     what Lumi says about the game when a child points at its tile

// i18n-ok: the English texts are put in below
export const WORLDS = [
  { id: 'zahlen',     label: 'Zahlen',     emoji: '🔢', say: 'Die Zahlen-Welt. Hier zählst und rechnest du.' },
  { id: 'buchstaben', label: 'Buchstaben', emoji: '🔤', say: 'Die Buchstaben-Welt. Hier geht es um Laute, Wörter und Buchstaben.' },
  { id: 'denken',     label: 'Knobeln',    emoji: '🧩', say: 'Die Knobel-Welt. Hier löst du Rätsel.' },
  { id: 'gefuehle',   label: 'Gefühle',    emoji: '💛', say: 'Die Gefühle-Welt. Hier geht es um Gefühle und Freunde.' },
  { id: 'malen',      label: 'Malen',      emoji: '🎨', say: 'Die Mal-Welt. Hier malst du.' },
]

// Flat colours from the pixel palette (styles/pixel.css) for the tile heads.
// i18n-ok: the English texts are put in below
export const MODULES = [
  { id: 'number-intro',  title: 'Zahlen entdecken', sub: 'Fang genau so viele',    emoji: '🧮', world: 'zahlen', scene: 'meadow',     minAge: 4, color: 'var(--px-gold)',   say: 'Zahlen entdecken. Fang genau so viele, wie das Schild zeigt.' },
  { id: 'letter-intro',  title: 'ABC-Abenteuer',    sub: 'Monster füttern',        emoji: '🔡', world: 'buchstaben', scene: 'meadow', minAge: 4, color: 'var(--px-sky)',    say: 'ABC-Abenteuer. Füttere die Buchstaben-Monster.' },
  { id: 'emotions',      title: 'Gefühlswelt',      sub: 'Gesichter lesen',        emoji: '😊', world: 'gefuehle', scene: 'meadow-calm', minAge: 4, color: 'var(--px-pink)',   say: 'Gefühlswelt. Finde alle, die sich so fühlen.' },
  { id: 'listen',        title: 'Hörabenteuer',     sub: 'Verstecken und finden', emoji: '🔊', world: 'buchstaben', scene: 'forest-calm', minAge: 4, color: 'var(--px-orange)', say: 'Hörabenteuer. Pass auf, wohin sie hüpfen, und finde sie wieder!' },
  { id: 'shadows',       title: 'Schattenrätsel',   sub: 'Taschenlampen-Jagd',     emoji: '🌑', world: 'denken', scene: 'night-sky',   minAge: 4, color: 'var(--px-night)',  say: 'Schattenrätsel. Fang die Schatten mit der Taschenlampe.' },
  { id: 'shapes',        title: 'Farbenreich',      sub: 'Farben mischen',         emoji: '🎨', world: 'malen', scene: 'room',      minAge: 4, color: 'var(--px-blue)',   say: 'Farbenreich. Mische die Farbe, die sich das Monster wünscht.' },
  { id: 'numbers',       title: 'Zahlenland',       sub: 'Punkt für Punkt',        emoji: '🌟', world: 'zahlen', scene: 'night-sky',  minAge: 5, color: 'var(--px-green)',  say: 'Zahlenland. Verbinde die Sterne der Reihe nach.' },
  { id: 'letters',       title: 'Buchstabenwald',   sub: 'Wörter schreiben',       emoji: '⌨️', world: 'buchstaben', scene: 'night-sky', minAge: 6, color: 'var(--px-teal)',   say: 'Buchstabenwald. Tippe Buchstaben und zaubere mit Tolubi.' },
  { id: 'words2',        title: 'Silben-Spaß',      sub: 'Von Silbe zu Silbe',     emoji: '🐸', world: 'buchstaben', scene: 'pond',   minAge: 5, color: 'var(--px-green)',  say: 'Silben-Spaß. Hüpf mit dem Frosch von Silbe zu Silbe.' },
  { id: 'bubbles',       title: 'Blasen-Blitz',     sub: 'Blasen antippen',        emoji: '🫧', world: 'zahlen', scene: 'sea',     minAge: 5, color: 'var(--px-sky)',    say: 'Blasen-Blitz. Tippe die richtigen Blasen an.' },
  { id: 'words',         title: 'Memo-Welt',        sub: 'Paare finden',           emoji: '🃏', world: 'denken', scene: 'forest',     minAge: 4, color: 'var(--px-pink)',   say: 'Memo-Welt. Finde die Paare.' },
  { id: 'patterns',      title: 'Musterpark',       sub: 'Wer fehlt in der Band?', emoji: '🥁', world: 'denken', scene: 'night-sky', minAge: 4, color: 'var(--px-orange)', say: 'Musterpark. Wer fehlt in der Band?' },
  { id: 'sort',          title: 'Sortier-Spaß',     sub: 'Ab in den Korb',       emoji: '🧺', world: 'denken', scene: 'room',     minAge: 4, color: 'var(--px-wood-light)', say: 'Sortier-Spaß. Leg jede Sache in den richtigen Korb.' },
  { id: 'weight',        title: 'Waage-Welt',       sub: 'Wippe-Katapult',         emoji: '🐭', world: 'zahlen', scene: 'meadow-calm',     minAge: 5, color: 'var(--px-parch-dark)', say: 'Waage-Welt. Schleudere die Maus zum Käse!' },
  { id: 'clock',         title: 'Kuckucksuhr',      sub: 'Tolubis Tag',              emoji: '🕐', world: 'zahlen', scene: 'room',     minAge: 6, color: 'var(--px-red)',    say: 'Kuckucksuhr. Stell die Uhr für Tolubis Tag.' },
  { id: 'maze',          title: 'Tolubi-Labyrinth',   sub: 'Den Weg finden',         emoji: '🌀', world: 'denken', scene: 'forest',     minAge: 4, color: 'var(--px-purple)', say: 'Tolubi-Labyrinth. Hilf Tolubi durch das Labyrinth.' },
  { id: 'rocket-math',   title: 'Rechen-Rakete',    sub: 'Planeten-Hüpfer',        emoji: '🚀', world: 'zahlen', scene: 'space',     minAge: 6, color: 'var(--px-blue)',   say: 'Rechen-Rakete. Hüpf mit der Rakete von Planet zu Planet.' },
  { id: 'shapes-land',   title: 'Formen-Land',      sub: 'Formen finden',          emoji: '🔷', world: 'denken', scene: 'meadow',     minAge: 4, color: 'var(--px-teal)',   say: 'Formen-Land. Finde Kreise, Dreiecke und Quadrate.' },
  { id: 'rhyme',         title: 'Reim-Theater',     sub: 'Was reimt sich?',        emoji: '🎭', world: 'buchstaben', scene: 'room', minAge: 5, color: 'var(--px-pink)',   say: 'Reim-Theater. Finde, was sich reimt.' },
  { id: 'initial-sound', title: 'Anlaut-Angeln',    sub: 'Anlaute angeln',         emoji: '🎣', world: 'buchstaben', scene: 'meadow-calm', minAge: 5, color: 'var(--px-gold)',   say: 'Anlaut-Angeln. Womit fängt das Wort an?' },
  { id: 'empathy',       title: 'Gefühlsdetektiv',  sub: 'Was ist passiert? Was hilft?', emoji: '🕵️‍♀️', world: 'gefuehle', scene: 'meadow', minAge: 5, color: 'var(--px-red)',    say: 'Gefühlsdetektiv. Was ist passiert, und was tut jetzt gut?' },
  { id: 'shape-build',   title: 'Formen-Werkstatt', sub: 'Aus Formen bauen',       emoji: '🧩', world: 'denken', scene: 'room',     minAge: 5, color: 'var(--px-orange)', say: 'Formen-Werkstatt. Baue Bilder aus Formen.' },
  { id: 'trace',         title: 'Buchstaben-Spuren', sub: 'Buchstaben und Zahlen', emoji: '📝', world: 'buchstaben', scene: 'room', minAge: 4, color: 'var(--px-sky)', say: 'Buchstaben-Spuren. Fahre Buchstaben und Zahlen mit dem Finger nach.' },
  { id: 'coloring',      title: 'Mal-Atelier',      sub: 'Frei malen',             emoji: '🖍️', world: 'malen', scene: 'room',      minAge: 4, color: 'var(--px-purple)', say: 'Mal-Atelier. Male, was du möchtest.' },
]

if (EN) {
  // The name of a game is the first sentence of what Tolubi says about it
  // (lib/en/lines.js): "Count and Catch. Catch exactly as many as …"
  const worlds = { zahlen: 'Numbers', buchstaben: 'Letters', denken: 'Puzzles', gefuehle: 'Feelings', malen: 'Art' }
  for (const w of WORLDS) { w.label = worlds[w.id]; w.say = LINES[`menue/welt-${w.id}`] }
  const subs = {
    'number-intro': 'Catch exactly that many', 'letter-intro': 'Feed the monsters', emotions: 'Read the faces', listen: 'Hide and find',
    shadows: 'Flashlight hunt', shapes: 'Mix the colors', numbers: 'Connect the dots', letters: 'Spell words', words2: 'Hop by syllable',
    bubbles: 'Pop the bubbles', words: 'Find the pairs', patterns: 'Who’s missing from the band?', sort: 'Into the basket', weight: 'Seesaw launch',
    clock: 'Tolubi’s day', maze: 'Find the way', 'rocket-math': 'Planet hopper', 'shapes-land': 'Find the shapes', rhyme: 'What rhymes?',
    'initial-sound': 'Fish for first sounds', empathy: 'What happened? What helps?', 'shape-build': 'Build with shapes', trace: 'Letters and numbers',
    coloring: 'Paint freely',
  }
  for (const m of MODULES) {
    m.say = LINES[`spielnamen/spiel-${m.id}`]
    m.title = m.say.slice(0, m.say.indexOf('. '))
    m.sub = subs[m.id]
  }
}

export const MODULE_BY_ID = Object.fromEntries(MODULES.map(m => [m.id, m]))
export const moduleTitle = id => MODULE_BY_ID[id]?.title ?? id

/**
 * The games a child sees. Parents can switch single games off in the parent
 * area (profile.hiddenGames); one always stays, so a broken save can't leave
 * an empty home screen.
 */
export function visibleModules(profile) {
  const hidden = new Set(Array.isArray(profile?.hiddenGames) ? profile.hiddenGames : [])
  const shown = MODULES.filter(m => !hidden.has(m.id))
  return shown.length ? shown : MODULES
}

/**
 * The games a child can start now: the visible ones, and without the full
 * version only the free ones (lib/fullVersion.js). Everything that picks a
 * game for the child (Lumi's ideas, the recommendations, the missions)
 * picks from these; the home screen still shows the others, locked.
 */
export const playableModules = (profile, fullVersion) => playableOnly(visibleModules(profile), fullVersion)

// The order in which a child new to the app meets the games: first
// counting, letters and feelings, the clock and the number line last.
const PATH = [
  'number-intro', 'letter-intro', 'trace', 'emotions', 'listen', 'shapes', 'shapes-land',
  'words', 'sort', 'patterns', 'shadows', 'maze', 'coloring', 'rhyme', 'initial-sound',
  'numbers', 'words2', 'bubbles', 'weight', 'empathy', 'shape-build',
  'letters', 'clock', 'rocket-math',
]
const pathIndex = id => { const i = PATH.indexOf(id); return i < 0 ? PATH.length : i }

// The age was asked in the onboarding and then never used. A child counts
// as 4 at the least (the app is made for children up to 8).
const ageOf = profile => Math.max(4, Math.min(8, profile?.age ?? 5))

/** All games, the ones that suit the child's age first. */
export function sortForAge(mods, profile) {
  const age = ageOf(profile)
  return [...mods].sort((a, b) =>
    (a.minAge > age) - (b.minAge > age) || pathIndex(a.id) - pathIndex(b.id))
}

/**
 * Three to six games for the top of the home screen ("Für dich"), instead of
 * all 24 at once: the game the child played last, games it has started and
 * not finished, then new games that suit its age — at most two from the
 * same world, so the row stays varied. Games the parents switched off are
 * left out, and so are the locked ones of the free version.
 */
export function recommend({ progress = {}, profile, lastPlayed, playedToday = [], count = 4, fullVersion = null }) {
  const age = ageOf(profile)
  const fits = m => m.minAge <= age
  const started = m => Object.values(progress[m.id]?.levelStars ?? {}).some(s => s >= 1)
  const done = m => !!progress[m.id]?.completed
  // how close a game is to the age (a 7-year-old gets the 6+ games first)
  const nearness = m => Math.abs(age - (m.minAge + 1))
  const byPath = (a, b) => pathIndex(a.id) - pathIndex(b.id)
  const mods = playableModules(profile, fullVersion)

  const picked = []
  const perWorld = {}
  const take = (m, why, cap = 2) => {
    if (!m || picked.some(p => p.mod.id === m.id)) return
    if ((perWorld[m.world] ?? 0) >= cap) return
    perWorld[m.world] = (perWorld[m.world] ?? 0) + 1
    picked.push({ mod: m, why })
  }

  const last = mods.find(m => m.id === lastPlayed?.moduleId)
  if (last && !done(last)) take(last, 'continue')

  mods.filter(m => fits(m) && started(m) && !done(m) && !playedToday.includes(m.id))
    .sort(byPath).forEach(m => picked.length < Math.ceil(count / 2) && take(m, 'started'))

  mods.filter(m => fits(m) && !started(m))
    .sort((a, b) => nearness(a) - nearness(b) || byPath(a, b))
    .forEach(m => picked.length < count && take(m, 'new'))

  // Few new games left (an older child who has tried everything): whatever
  // is not mastered yet, then anything.
  ;[...mods].sort(byPath).forEach(m => picked.length < count && !done(m) && take(m, 'started', 9))
  ;[...mods].sort(byPath).forEach(m => picked.length < count && take(m, 'again', 9))
  return picked
}
