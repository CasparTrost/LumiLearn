import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { quietSwipes } from '../lib/steadyScreen.js'
import { useApp, MAX_LEVELS, hasLevels, needsHelpFirst } from '../AppContext.jsx'
import { HudBar, PxIcon, PixelLumi } from '../components/PixelUI.jsx'
import InfoButton from '../components/InfoButton.jsx'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import MusicButton from '../components/MusicControls.jsx'
import TileArt from '../components/TileArt.jsx'
import LumiBuddy from '../components/LumiBuddy.jsx'
import { stopNarration, lockPreviews, leaveGame } from '../narrator.js'
import FitBox from '../components/FitBox.jsx'
import { lazyWithReload } from '../lib/lazyWithReload.js'
import { PauseContext } from '../lib/pause.js'
import { result } from '../lib/score.js'
import { MODULE_BY_ID } from '../modules.js'
import { line } from '../lib/lumiLines.js'
import { tr } from '../lib/lang.js'
import Scene from '../components/play/Scene.jsx'

const LOADERS = {
  numbers:         () => import('../games/NumbersGame.jsx'),
  letters:         () => import('../games/TyperGame.jsx'),
  listen:          () => import('../games/ListenGame.jsx'),
  words:           () => import('../games/MemoryGame.jsx'),
  patterns:        () => import('../games/ChoiceGame.jsx'),
  shapes:          () => import('../games/PainterGame.jsx'),
  emotions:        () => import('../games/EmotionGame.jsx'),
  maze:            () => import('../games/MazeGame.jsx'),
  shadows:         () => import('../games/ShadowGame.jsx'),
  bubbles:         () => import('../games/BubblePopGame.jsx'),
  sort:            () => import('../games/SortGame.jsx'),
  clock:           () => import('../games/ClockGame.jsx'),
  words2:          () => import('../games/WordBuilderGame.jsx'),
  weight:          () => import('../games/WeightGame.jsx'),
  'number-intro':  () => import('../games/NumberIntroGame.jsx'),
  'letter-intro':  () => import('../games/LetterIntroGame.jsx'),
  coloring:        () => import('../games/ColoringGame.jsx'),
  'shape-build':   () => import('../games/ShapeBuildGame.jsx'),
  'empathy':       () => import('../games/EmpathyGame.jsx'),
  'initial-sound': () => import('../games/InitialSoundGame.jsx'),
  'rhyme':         () => import('../games/RhymeGame.jsx'),
  'shapes-land':   () => import('../games/ShapeLandGame.jsx'),
  'rocket-math':   () => import('../games/RocketMathGame.jsx'),
  trace:           () => import('../games/TraceGame.jsx'),
}

// Games whose code is in the browser already: they start without a
// connection, too.
const loaded = new Set()
const load = id => (LOADERS[id] ?? LOADERS.patterns)().then(m => { loaded.add(id); return m })
export const isGameLoaded = id => loaded.has(id)
/** The game's code, from the network or from the offline copy (public/sw.js). */
export const ensureGame = id => (loaded.has(id) ? Promise.resolve() : load(id))

// A lazy component remembers a failed load for good, so "Nochmal" after a
// lost connection needs a fresh one: one per game and attempt.
const lazyCache = {}
function gameComponent(id, attempt) {
  const key = `${id}:${attempt}`
  return lazyCache[key] ??= lazyWithReload(() => load(id))
}

/** Fetch a game's code ahead (tile hover, recommendations), quietly. */
export function prefetchGame(id) {
  if (loaded.has(id) || (typeof navigator !== 'undefined' && navigator.onLine === false)) return
  load(id).catch(() => {})
}

function GameLoadingFallback() {
  return (
    <div style={{
      flex:1, display:'flex', alignItems:'center', justifyContent:'center',
      flexDirection:'column', gap:16, background:'var(--bg)',
    }}>
      <PixelLumi size={96} />
      <div style={{ fontFamily:'var(--font-heading)', fontSize:20, fontWeight:700, color:'var(--px-ink)' }}>
        {tr('Spiel wird geladen …', 'Loading the game…')}
      </div>
    </div>
  )
}

// Diese Spiele rechnen mit echten Zeigerkoordinaten oder zeichnen auf eine
// Leinwand — ein Maßstab würde dort Treffer verschieben oder Pixel verwaschen.
// Sie bemessen sich stattdessen selbst an ihrem Container.
const NO_SCALE = new Set(['trace', 'bubbles', 'clock', 'coloring', 'numbers', 'shapes', 'shadows', 'maze', 'sort', 'letter-intro', 'patterns', 'initial-sound', 'rocket-math', 'weight', 'listen'])

const SAY_QUIT = line('menue/wirklich-aufhoeren')

export default function GameScreen() {
  const { state, dispatch } = useApp()
  const { moduleId, level } = state.currentGame ?? { moduleId: 'numbers', level: 1 }
  const mod = MODULE_BY_ID[moduleId] ?? MODULE_BY_ID.numbers
  const maxLevel = MAX_LEVELS[moduleId] ?? 5

  // Ein Satz aus dem vorigen Spiel lief bisher weiter, während das nächste
  // schon seine Ansage startete — zwei Stimmen übereinander. Beim Wechsel und
  // beim Verlassen wird alles Gesprochene gestoppt.
  // Beim Betreten und beim Wechsel gilt dasselbe wie bei einer neuen Aufgabe:
  // erst die Ansage, dann darf das Darüberfahren vorlesen.
  useEffect(() => { lockPreviews(); return leaveGame }, [moduleId, level])

  // Time in the game, for the parent area and the daily time limit
  // (at the end of a round before the result, else as the game is left: the
  // results asked for the time while the last round was still missing in it,
  // and said "Level 2 ist offen!" over the button "Zur Startseite")
  const startedAt = useRef(Date.now())
  const bookTime = useCallback(() => {
    const now = Date.now()
    dispatch({ type: 'ADD_PLAYTIME', payload: { ms: now - startedAt.current } })
    startedAt.current = now
  }, [dispatch])
  useEffect(() => {
    startedAt.current = Date.now()
    return bookTime
  }, [moduleId, level, bookTime])

  // While the help or the "really stop?" question is open the game is
  // paused (timers, spawning, the dragon …): games read it with usePaused()
  // from lib/pause.js.
  const [helpOpen, setHelpOpen] = useState(false)
  const [askQuit, setAskQuit] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => { setHelpOpen(false); setAskQuit(false) }, [moduleId, level])

  // The system back button asks too (App.jsx)
  useEffect(() => {
    const onBack = () => setAskQuit(true)
    window.addEventListener('lumi:back', onBack)
    return () => window.removeEventListener('lumi:back', onBack)
  }, [])

  const GameComponent = gameComponent(moduleId, attempt)

  // A game the child has never played explains itself first: the help box
  // is up, Lumi reads it, and the game starts when the child has ticked it
  // off (its own first words would talk over the explanation)
  const firstHelp = needsHelpFirst(state.profiles[state.activeProfileId], moduleId)
  useEffect(() => { if (firstHelp) ensureGame(moduleId).catch(() => {}) }, [firstHelp, moduleId])

  // One result per round played: a second tap on a game's last button (or a
  // timer firing twice) counted the game twice — plays, review, stars
  const completed = useRef(false)
  useEffect(() => { completed.current = false }, [moduleId, level, attempt])
  const open = useRef(true)
  useEffect(() => { open.current = true; return () => { open.current = false } }, [])

  const handleComplete = ({ score, total, stars: providedStars }) => {
    // (a game that is already closed has no result: a late one threw the
    // child out of the next game)
    if (completed.current || !open.current) return
    completed.current = true
    // Games that rate by something other than first-try answers (Memo by
    // moves) pass their own stars, the number they show the child; all
    // others are rated the same way (lib/score.js), score kept in 0..total.
    const r = result(score, total)
    bookTime()
    dispatch({ type: 'FINISH_GAME', payload: { moduleId, level, stars: providedStars ?? r.stars, score: r.score, total } })
  }

  // a quick stroke must not swallow the tap after it
  const frame = useRef(null)
  useEffect(() => quietSwipes(frame.current), [])

  const quit = () => { stopNarration(); dispatch({ type: 'NAVIGATE', payload: 'home' }) }

  return (
    <div ref={frame} data-module={moduleId} style={{
      height: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden',
      // Parchment with a faint pixel grid, the table the game is played on
      background: 'var(--bg)',
      backgroundImage: 'linear-gradient(rgba(138,79,34,0.05) 2px, transparent 2px), linear-gradient(90deg, rgba(138,79,34,0.05) 2px, transparent 2px)',
      backgroundSize: '32px 32px',
    }}>
      {/* HUD. On a phone the game's picture stands for its name: the title
          was cut off in 22 of 24 games ("Zahlen entdec…") */}
      <HudBar>
        <button
          className="px-btn px-btn--wood px-btn--icon"
          onClick={() => setAskQuit(true)}
          aria-label={tr('Spiel verlassen', 'Leave the game')}
          style={{ flexShrink: 0 }}
        >
          <PxIcon name="back" size={20} color="#fff" />
        </button>
        <span className="hud-hide-xs" style={{ display: 'flex', flexShrink: 0 }}><TileArt mod={mod} size={44} /></span>
        <span className="px-title hud-hide-sm" style={{ fontSize: 'clamp(16px,3vw,28px)', flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {mod.title}
        </span>
        <span className="hud-only-sm" style={{ flex: 1 }} />
        <LumiBuddy size={44} />
        {hasLevels(moduleId) && (
          <span className="px-chip" style={{ fontFamily: 'var(--font-heading)', fontSize: 17, flexShrink: 0 }}
            aria-label={tr(`Level ${level} von ${maxLevel}`, `Level ${level} of ${maxLevel}`)}>
            <span className="hud-hide-sm">{tr('Level', 'Level')}&nbsp;</span>{level}/{maxLevel}
          </span>
        )}
        <MusicButton />
        <InfoButton moduleId={moduleId} onOpenChange={setHelpOpen} first={firstHelp}
          onConfirm={() => dispatch({ type: 'HELP_SEEN', payload: moduleId })} onLeave={quit} />
      </HudBar>

      {/* Game, in front of its world: a meadow, the sea, the night sky …
          that moves and cheers along (components/play/Scene.jsx) */}
      {/* pl-game: the backdrop's birds, butterflies and fish stay away
          while a game is running (play.css) */}
      <div className="pl-game" data-game={moduleId} style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <Scene theme={mod.scene} />
      {/* positioned, above the scene: games that lay themselves out
          (NO_SCALE) were painted underneath the absolutely placed scene */}
      <div style={{ position: 'relative', zIndex: 1, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <ErrorBoundary key={`${moduleId}-${attempt}`} moduleId={moduleId}
        onRetry={() => setAttempt(a => a + 1)}
        onHome={() => dispatch({ type: 'NAVIGATE', payload: 'home' })}>
        <PauseContext.Provider value={helpOpen || askQuit}>
        <Suspense fallback={<GameLoadingFallback />}>
          {firstHelp ? null : NO_SCALE.has(moduleId)
            ? <GameComponent moduleId={moduleId} level={level} onComplete={handleComplete} />
            // key: jedes Spiel misst seine nötige Höhe neu, statt die des
            // vorigen zu erben
            : <FitBox key={`${moduleId}-${level}`}>
                <GameComponent moduleId={moduleId} level={level} onComplete={handleComplete} />
              </FitBox>}
        </Suspense>
        </PauseContext.Provider>
      </ErrorBoundary>
      </div>
      </div>

      {/* The back arrow sits where small hands hold a tablet: it asks first
          instead of ending the round at once */}
      {askQuit && (
        <ConfirmDialog kid
          title={tr('Wirklich aufhören?', 'Do you want to stop?')}
          say={SAY_QUIT}
          noLabel={tr('Weiterspielen', 'Keep playing')}
          yesLabel={tr('Aufhören', 'Stop')}
          onNo={() => { stopNarration(); setAskQuit(false) }}
          onYes={quit}
        />
      )}
    </div>
  )
}
