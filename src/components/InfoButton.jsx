import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { narrate, stopNarration, afterNarration } from '../narrator.js'
import { MODULE_BY_ID } from '../modules.js'
import { useFocusTrap } from '../hooks/useFocusTrap.js'
import { helpLine } from '../lib/lumiLines.js'
import { EN, tr } from '../lib/lang.js'
import { PxIcon } from './PixelUI.jsx'
import TileArt from './TileArt.jsx'

// Help per game. Read aloud when the dialog opens (most children who play
// can't read yet), so the texts are written to be heard: short sentences,
// no "lies", no keyboard talk, nothing that depends on seeing the words.
// fresh: rewritten for the rebuilt game (docs/spielideen.md), not recorded yet.
// i18n-ok: in English the dialog shows the recorded sentences themselves (helpOf)
const INFO = {
  'number-intro':  { emoji: '🔢', title: 'Zahlen entdecken', text: 'Zieh das Tier mit dem Finger unter das Obst und fang genau so viele, wie auf dem Schild stehen. Hast du genug, drück auf den gelben Mund. Dann wird gegessen.' },
  'letter-intro':  { emoji: '🔡', title: 'ABC-Abenteuer', text: 'Das Monster frisst nur Sachen, die mit seinem Buchstaben anfangen. Tippe sie an, wenn sie vorbeifliegen. Sind zwei Monster da, zieh jede Sache zu ihrem Monster.' },
  'initial-sound': { emoji: '🎣', title: 'Anlaut-Angeln', text: 'Tolubi angelt lustige Sachen aus dem Teich. Womit fängt das Wort an? Bring den Fang in den Eimer mit dem richtigen Buchstaben. Tippst du einen Frosch an, quakt er seinen Buchstaben.' },
  rhyme:           { emoji: '🎭', title: 'Reim-Theater', text: 'Tippe auf den Ballon, der sich reimt, dann spielen die zwei eine lustige Szene. Auf dem Trapez drückst du Grün, wenn es sich reimt, und Rot, wenn nicht. Später tippst du den an, der sich nicht reimt: Den holt der Haken von der Bühne. Zum Schluss fängt Tolubi einen Vers an, und du tippst das Reimwort dazu.' },
  numbers:         { emoji: '🌟', title: 'Zahlenland', text: 'Am Himmel verstecken sich Bilder. Tippe die Sterne der Reihe nach an oder fahre mit dem Finger von Stern zu Stern. Beim letzten Stern erscheint das Bild.' },
  letters:         { emoji: '⌨️', title: 'Buchstabenwald', text: 'Tippe die Buchstaben, die am Ast hängen, dann zaubert Tolubi das Ding aus dem Kessel. Später fallen die Buchstaben von den Bäumen: Tippe sie, bevor der Igel sie holt. Am Ende hat ein Rabe das letzte Wort geklaut: Jeder Buchstabe kostet ihn eine Feder.' },
  listen:          { emoji: '👂', title: 'Hörabenteuer', text: 'Die Dinge hüpfen in die Büsche, dann tauschen die Büsche die Plätze. Tolubi ruft eins oder zeigt sein Wort auf einem Schild. Tipp auf den Busch, in dem es jetzt steckt!' },
  words:           { emoji: '🃏', title: 'Memo-Welt', text: 'Dreh immer zwei Karten um: Zwei gleiche gehören dir. Ab Level drei spielst du abwechselnd mit Tolubi. Wer mehr Paare hat, gewinnt. Ab Level fünf liegt eine Zauberkarte mit Augen dabei: Wer sie umdreht, sieht kurz alle Karten.' },
  patterns:        { emoji: '🥁', title: 'Musterpark', text: 'Die Tiere spielen der Reihe nach, ein Hocker ist leer. Hör gut zu: Wer fehlt? Setz das passende Tier auf den Hocker.' },
  shapes:          { emoji: '🎨', title: 'Farbenreich', text: 'Das Monster zeigt in seiner Denkblase, welche Farbe es haben möchte. Tippe auf die Farbflaschen, bis der Tank diese Farbe hat, und zieh dann am Hebel. Am Rad am Tank lässt du die Farbe wieder ab.' },
  emotions:        { emoji: '😊', title: 'Gefühlswelt', text: 'Tolubi zeigt dir ein Gesicht und sagt das Gefühl. Finde das Tier, das sich genauso fühlt, und tippe es an. Dann gehen alle Fenster zu, und gleich suchst du das nächste. Tippst du auf das Schild, sagt Tolubi das Gefühl noch einmal.' },
  empathy:         { emoji: '🕵️‍♀️', title: 'Gefühlsdetektiv', text: 'Tippe auf die Lupe und schau, was passiert. Dann tippe auf das Gesicht, das passt. Und such aus, was dem Tier jetzt gut tut. Du siehst gleich, ob es hilft.' },
  maze:            { emoji: '🌀', title: 'Tolubi-Labyrinth', text: 'Sammle alle Zaubertränke, dann geht das Tor auf. Der Drache bewacht seinen Weg: Lauf nicht in ihn hinein, sonst kostet es ein Herz. Ab Level 3 liegen drei Münzen versteckt; findest du alle, öffnet sich am Tor die Schatztruhe.' },
  shadows:         { emoji: '🌑', title: 'Schattenrätsel', text: 'Leuchte mit der Taschenlampe ins dunkle Zimmer. Ein Schatten im Licht bleibt stehen: Zieh das passende Bild darauf oder tippe es an. Die Glühbirne macht kurz alles hell, und die Katze läuft nur weg.' },
  bubbles:         { emoji: '🫧', title: 'Blasen-Blitz', text: 'Der Krake wünscht sich Blasen mit einer Zahl. Tippe alle Blasen an, die so viele Punkte oder diese Zahl zeigen. Kommt eine Riesenblase vorbei und passt, regnet es Sterne.' },
  sort:            { emoji: '🧺', title: 'Sortier-Spaß', text: 'Auf dem Förderband kommen Sachen angefahren. Zieh jede Sache zu dem Korbmonster, das sie sammelt; sein Schild zeigt, was in seinen Korb gehört. Du kannst auch erst die Sache und dann das Monster antippen. Später kommt Müll in die Tonne.' },
  clock:           { emoji: '🕐', title: 'Kuckucksuhr', text: 'Dreh die Zeiger, bis die Uhr die Zeit von der Karte zeigt. Bei zwei Zeigern drückst du danach auf den Haken. Stehen drei Zeiten zur Wahl, tippst du die an, die die Uhr zeigt.' },
  words2:          { emoji: '🐸', title: 'Silben-Spaß', text: 'Sag das Wort und klatsch dazu: Jedes Klatschen ist ein Tipp ins Wasser, und der Frosch hüpft auf ein Seerosenblatt. Ist das Wort zu Ende, tippst du auf das Ding am Ufer, dann springt er hinüber. Manchmal legst du die Silben-Blätter der Reihe nach.' },
  weight:          { emoji: '🐭', title: 'Waage-Welt', text: 'Wirf etwas auf die Wippe: Je schwerer es ist, desto höher fliegt das Tier. Es soll genau bis zu seinem Futter kommen. Später zählst du Pakete zusammen. Dann vergleichst du zwei Sachen auf der Wippe und ordnest sie auf der Treppe von leicht nach schwer. Zum Schluss machst du die Wippe gerade.' },
  'rocket-math':   { emoji: '🚀', title: 'Rechen-Rakete', text: 'Rechne aus, wo die Rakete landet. Nimm sie mit dem Finger und flieg sie zu dem Planeten: Wo du loslässt, landet sie. Du kannst auch die Flamme drücken, dann hüpft sie einen Planeten weiter, mit der zweiten Flamme zurück, und der grüne Haken landet. Später tippst du gleich auf den richtigen Planeten, und zum Schluss zeigst du, wie viele Hüpfer es sind.' },
  'shapes-land':   { emoji: '🔷', title: 'Formen-Land', text: 'Die Eule zeigt dir in ihrer Lupe eine Form. Tippe im Bild alle Formen an, die so aussehen. Manchmal stellst du Formen der Größe nach auf, setzt eine Parade fort oder legst die passende Form auf ein Ding.' },
  'shape-build':   { emoji: '🧩', title: 'Formen-Werkstatt', text: 'Ein Tier wünscht sich etwas. Zieh die Formen an ihren Platz, bis es fertig ist. Mit dem Pfeil drehst du eine Form, und manchmal ist ein Teil zu viel. Am Ende darfst du selbst bauen.' },
  trace:           { emoji: '📝', title: 'Buchstaben-Spuren', text: 'Leg den Finger auf den grünen Punkt und fahre den Weg nach. Die Schnecke fährt mit und sammelt die Sterne. Fertige Buchstaben und Zahlen werden lebendig.' },
  coloring:        { emoji: '🖍️', title: 'Mal-Atelier', text: 'Tippe auf eine Farbe und mal mit dem Finger, oder fülle eine Fläche mit dem Eimer. Probier den Regenbogen-Pinsel, den Glitzer und die Stempel! Mit Fertig hängt dein Bild an deiner Wand. Bei den Bildern kannst du mit einem Erwachsenen auch ein eigenes Bild zum Ausmalen holen. Fertige Bilder kannst du speichern oder drucken.' },
}

function helpOf(id) {
  const german = INFO[id]
  if (!german) return { emoji: '❓', title: tr('Wie geht das?', 'How does it work?'), text: tr('Schau dir die Aufgabe an und tippe auf die richtige Antwort!', 'Look at the task and tap the right answer!') }
  if (!EN) return german
  const said = helpLine(id).text, end = said.indexOf('. ')
  return { emoji: german.emoji, title: said.slice(0, end), text: said.slice(end + 2) }
}

/**
 * The ? button and its help box.
 *
 *   first      the child plays this game for the first time: the box comes
 *              up by itself, Lumi reads it, and it has to be ticked off (the
 *              game starts only then; GameScreen). No tap outside closes it.
 *   onConfirm  the box was ticked off
 *   onLeave    the arrow back in that first box: not this game after all
 */
export default function InfoButton({ moduleId, onOpenChange, first = false, onConfirm, onLeave }) {
  const [open, setOpenState] = useState(first)
  const [must, setMust] = useState(first)       // the first time: to be ticked off
  const [heard, setHeard] = useState(!first)    // Lumi has read it to the end
  const waiting = useRef(null)
  // A game that was rebuilt has a new help text; Lumi's recording of the
  // old one would describe the old game (fresh: browser voice until the
  // new text is recorded)
  const read = () => narrate([(!help.fresh && helpLine(moduleId)) || { text: `${info.title}. ${info.text}` }])
  // Opening reads the help aloud and pauses the game (GameScreen passes
  // onOpenChange to its PauseContext); closing stops the reading.
  const setOpen = v => {
    setOpenState(v)
    onOpenChange?.(v)
    if (v) read()
    else stopNarration()
  }
  // The first time: read it once the screen is there; the tick beckons
  // when Lumi is through (or cannot be heard at all)
  const listen = () => {
    waiting.current?.()
    read()
    waiting.current = afterNarration(() => setHeard(true), { minMs: 1500, maxMs: 45000 })
  }
  useEffect(() => {
    setMust(first); setHeard(!first); setOpenState(first)
    if (!first) return
    const id = setTimeout(listen, 450)
    return () => { clearTimeout(id); waiting.current?.(); waiting.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first, moduleId])
  const confirm = () => {
    setOpen(false)
    if (must) { setMust(false); onConfirm?.() }
  }
  const help = helpOf(moduleId)
  // the name as on the tiles (modules.js), one spelling everywhere
  const info = { ...help, title: MODULE_BY_ID[moduleId]?.title ?? help.title }
  const mod = MODULE_BY_ID[moduleId]

  // Escape closes the help, like a tap outside it; the focus stays inside
  // while it is open and goes back to the ? button afterwards
  const trapRef = useFocusTrap(open, { onEscape: () => { if (!must) setOpen(false) } })

  // A phone held sideways is lower than the dialog was tall (its picture
  // was cut off at the top and the button touched the edge): there the
  // picture stands beside the title and the dialog is wider and flatter.
  const low = open && typeof window !== 'undefined' && window.innerHeight <= 480
  // a small phone held upright: closer together, so that a long text does not
  // push the button below the edge
  const small = !low && typeof window !== 'undefined' && window.innerHeight < 620

  return (
    <>
      <button
        className="px-btn px-btn--parch px-btn--icon"
        onClick={() => setOpen(true)}
        aria-label={tr('Spielanleitung anzeigen', 'Show how to play')}
        style={{ flexShrink: 0, fontSize: 24, lineHeight: 1 }}
      >
        ?
      </button>

      {/* In a portal on <body>: inside the screen's animated container a
          fixed overlay is positioned against that container, not the window */}
      {createPortal(<AnimatePresence>
        {open && (
          <motion.div
            key="info-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => { if (!must) setOpen(false) }}
            data-help={must ? 'first' : 'open'} data-window
            style={{
              position: 'fixed', inset: 0, zIndex: 900,
              background: 'rgba(42, 27, 61, 0.60)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: low ? 8 : small ? 12 : 24,
            }}
          >
            <motion.div
              ref={trapRef}
              initial={{ scale: 0.72, opacity: 0, y: 32 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.82, opacity: 0, y: 18 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              onClick={e => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={info.title}
              className="px-panel"
              style={{
                padding: low ? '14px 24px' : small ? '16px 18px' : '36px 28px 28px',
                maxWidth: low ? 700 : 420, width: '100%',
                maxHeight: '100%', overflowX: 'hidden', overflowY: 'auto',
                display: 'flex', flexDirection: low ? 'row' : 'column', flexWrap: low ? 'wrap' : 'nowrap',
                // safe: too tall, it scrolls from its top (plain "center" cuts the top off for good)
                alignItems: 'center', justifyContent: 'safe center', gap: low ? '8px 14px' : small ? 8 : 18,
                textAlign: 'center',
                position: 'relative',
              }}
            >
              {/* The game's own picture, as on its tile and in the game's bar
                  (the emoji was a different picture: the maze's 🌀 is a whirl) */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 22, delay: 0.08 }}
                style={{
                  fontSize: low ? 44 : small ? 52 : 72, lineHeight: 1, zIndex: 1, flexShrink: 0,
                  // a hard pixel shadow, like Lumi's (no soft glow); the
                  // picture brings its own
                  filter: mod ? undefined : 'drop-shadow(0 4px 0 rgba(42,27,61,0.35))',
                }}
              >
                {mod ? <TileArt mod={mod} size={low ? 44 : small ? 52 : 72} bare /> : info.emoji}
              </motion.div>

              {/* Title */}
              <div style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'clamp(22px,5vw,28px)',
                fontWeight: 800,
                color: 'var(--px-ink)',
                zIndex: 1,
              }}>
                {info.title}
              </div>

              {/* Text */}
              <div style={{
                fontFamily: 'var(--font-body, sans-serif)',
                fontSize: 'clamp(16px,3.5vw,19px)',
                color: 'var(--text-secondary)',
                maxWidth: low ? 'none' : 340, flexBasis: low ? '100%' : 'auto',
                lineHeight: low || small ? 1.45 : 1.65,
                zIndex: 1,
              }}>
                {info.text}
              </div>

              {/* Close button. The first time it is the tick that starts the
                  game: green and ready at once (a child that knows the game
                  need not wait for the reading); when Lumi is through, it
                  beckons */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: low ? 2 : 6, zIndex: 1, flexBasis: low ? '100%' : 'auto' }}>
                {must && (
                  <button className="px-btn px-btn--parch px-btn--icon" onClick={listen} aria-label={tr('Noch einmal vorlesen', 'Read it again')}
                    style={{ fontSize: 24, lineHeight: 1, minWidth: 52, minHeight: 52 }}>
                    🔊
                  </button>
                )}
                <motion.button
                  className={`px-btn px-btn--green ${must ? 'px-btn--lg' : 'px-btn--md'}`}
                  onClick={confirm}
                  data-help-ok=""
                  animate={must && heard ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                  transition={must && heard ? { duration: 1.1, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.15 }}
                >
                  {must ? tr('Los geht\u2019s! ✅', 'Let\u2019s go! ✅') : tr('Alles klar! 👍', 'Got it! 👍')}
                </motion.button>
              </div>
              {must && onLeave && (
                <button className="px-btn px-btn--wood px-btn--icon" onClick={() => { setOpen(false); onLeave() }} aria-label={tr('Zurück zu den Spielen', 'Back to the games')}
                  style={{ position: 'absolute', left: 10, top: 10, zIndex: 2 }}>
                  <PxIcon name="back" size={20} color="#fff" />
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </>
  )
}
