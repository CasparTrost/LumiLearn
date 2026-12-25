import { useState, useEffect, useLayoutEffect, useMemo, useRef, Suspense } from 'react'
import { motion } from 'framer-motion'
import { useApp, MAX_LEVELS, hasLevels, todayMs, profileWardrobeStars } from '../AppContext.jsx'
import { useT } from '../i18n.js'
import { tr } from '../lib/lang.js'
import { PxStar, PxIcon, HudBar } from '../components/PixelUI.jsx'
import TileArt from '../components/TileArt.jsx'
import ProfileSwitcher from '../components/ProfileSwitcher.jsx'
import LevelPicker, { unlockedUpTo } from '../components/LevelPicker.jsx'
import MusicButton from '../components/MusicControls.jsx'
import LumiCharacter from '../components/LumiCharacter.jsx'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import { Scene, Critter, Art } from '../components/play/index.js'
import { useProfile } from '../hooks/useProfile.js'
import { readStore, writeStore } from '../hooks/safeStorage.js'
import { useFocusTrap } from '../hooks/useFocusTrap.js'
import { narrate, stopNarration } from '../narrator.js'
import { hearable } from '../lib/hearable.js'
import { lazyWithReload } from '../lib/lazyWithReload.js'
import { journeyArt, asset } from '../lib/assets.js'
import { unseenItems } from '../lib/wardrobe.js'
import { shapesOwed, firstChoiceOwed, offeredFirst, offerFirstByItself } from '../lib/shapes.js'
import { ShapesIcon, ChildLumi, childOverhang } from '../components/ShapeFigure.jsx'
import { WORLDS, MODULE_BY_ID, recommend, sortForAge, visibleModules } from '../modules.js'
import { prefetchGame, isGameLoaded, ensureGame } from './GameScreen.jsx'
import { line, gameLine } from '../lib/lumiLines.js'
import { startStop, pendingMove } from '../lib/journeyNav.js'
import { isLocked } from '../lib/fullVersion.js'
import { useDayStreak } from '../lib/dayStreak.js'
import LockedGame, { LockBadge } from '../components/LockedGame.jsx'

// Rarely opened (only via the settings gear) and pulls in its own sizeable
// UI (PIN gate, stats, error log, profile management) — no reason to ship
// it in the initial bundle every kid loading the home screen pays for.
const ParentScreen = lazyWithReload(() => import('./ParentScreen.jsx'))

const cardVariants = {
  hidden:  { opacity:0, y:44, scale:0.88 },
  visible: (i) => ({ opacity:1, y:0, scale:1, transition:{ delay: i*0.04, type:'spring', stiffness:340, damping:18 } }),
}


// Module-level (not component state): HomeScreen remounts fresh every time
// the router switches state.screen back to 'home', so a plain useEffect([])
// fires on every return trip. Greeted once per app open and per child — a
// sibling who takes over is greeted too (the flag used to be global).
const greeted = new Set()

function timeGreeting(t) {
  const h = new Date().getHours()
  return h < 12 ? t('home.morning') : h < 17 ? t('home.afternoon') : t('home.evening')
}
// the same in Lumi's recorded voice
const timeLine = () => {
  const h = new Date().getHours()
  return line(h < 12 ? 'begruessung/morgen' : h < 17 ? 'begruessung/tag' : 'begruessung/abend')
}

/**
 * What Lumi says when a child arrives — not the same sentence every time —
 * and then Lumi's idea for the first game. All in Lumi's recorded voice
 * (lib/lumiLines.js); a recording can't say the child's name, so the
 * greeting doesn't either — a name read by the browser voice in the
 * middle of Lumi's sentence sounded like a second speaker.
 */
function greetingParts({ lastPlayed, idea }) {
  const say = idea && gameLine(idea.mod.id)
  if (!lastPlayed) return [line('begruessung/neu'), ...(say ? [say] : [])]
  const n = parseInt(readStore('lumi_greet_n', '0'), 10) || 0
  writeStore('lumi_greet_n', n + 1)
  const options = [
    [line('begruessung/wieder-da'), ...(say ? [say] : [])],
    [timeLine(), ...(say ? [say] : [])],
  ]
  return options[n % options.length]
}

/** The next game of today's plan (skipping the movement break), or null. */
export function nextIdea(journey) {
  const stops = journey?.stops ?? []
  const done = journey?.done ?? []
  const idx = stops.findIndex((st, i) => st.moduleId && !done.includes(i))
  return idx === -1 ? null : { idx, stop: stops[idx], mod: MODULE_BY_ID[stops[idx].moduleId] }
}

// Where a one-word title breaks on a narrow tile: at the joint of the two
// words ("Gefühls-detektiv"). The browser's own hyphenation made
// "Gefühlsdetek-tiv" and "Schattenrät-sel" of them.
const JOINT = /^(Gefühls|Schatten|Buchstaben|Zahlen|Farben|Muster|Kuckucks|Hör)(?=[a-zäöü])/
const tileTitle = title => title.replace(JOINT, '$1\u00ad')
// "Buchstaben-" is a hair wider than a tile of a 360 px phone: a little
// smaller there (it became "Buchstabe nwald")
const titleSize = title => (tileTitle(title).split(/[\u00ad\s-]/).some(part => part.length > 9) ? 'clamp(12px, 3.6vw, 14px)' : 14)

// ── A game tile ─────────────────────────────────────────────────────────────
// All tiles the same size, in rows: the round picture says what the game is
// (most children here can't read). The tile starts the game at the current
// level; the small ★ button under it picks another level.
// A game of the full version in the free version (`locked`) stays on its
// row, so the parents see everything there is, but quieter: paler, a small
// padlock, no level button, and Lumi doesn't call out its name.
function GameTile({ mod, p, index, onPlay, onLevels, locked }) {
  const maxLvl    = MAX_LEVELS[mod.id] ?? 10
  const curLevel  = p.currentLevel ?? 1
  const canPick   = !locked && unlockedUpTo(p, maxLvl) > 1
  const bestTotal = Object.values(p.levelStars ?? {}).reduce((a, b) => a + (b ?? 0), 0)

  return (
    <motion.div custom={index} initial="hidden" animate="visible" variants={cardVariants}
      data-locked={locked ? '1' : undefined}
      style={{
        display:'flex', flexDirection:'column', alignItems:'center', gap:6, padding:'12px 8px 8px',
        background: locked ? 'rgba(255,253,247,0.72)' : '#fffdf7', border:'3px solid var(--px-ink)', borderRadius:16,
        boxShadow: locked ? '0 2px 0 rgba(42,27,61,0.22)' : '0 4px 0 rgba(42,27,61,0.3)', minWidth:0,
      }}>
      <motion.button
        whileHover={locked ? undefined : { y:-3 }} whileTap={{ scale:0.94 }}
        onClick={() => onPlay(mod)}
        onPointerEnter={locked ? undefined : () => prefetchGame(mod.id)}
        onFocus={locked ? undefined : () => prefetchGame(mod.id)}
        {...(locked ? {} : hearable(mod.say, { src: gameLine(mod.id)?.src }))}
        aria-label={locked ? tr(`${mod.title}. Noch zu`, `${mod.title}. Not open yet`)
          : hasLevels(mod.id) ? tr(`${mod.title}, Level ${curLevel} von ${maxLvl}, ${bestTotal} Sterne. Spielen`, `${mod.title}, level ${curLevel} of ${maxLvl}, ${bestTotal} ${bestTotal === 1 ? 'star' : 'stars'}. Play`)
          : tr(`${mod.title}. Spielen`, `${mod.title}. Play`)}
        style={{ all:'unset', cursor:'pointer', display:'flex', flexDirection:'column', alignItems:'center', gap:8, width:'100%' }}>
        <div style={{ position:'relative', width:'min(84px, 100%)', aspectRatio:'1', flexShrink:0 }}>
          <div style={{
            width:'100%', height:'100%', borderRadius:'50%', boxSizing:'border-box',
            background:`radial-gradient(circle at 35% 30%, rgba(255,255,255,0.55), transparent 55%), ${mod.color}`,
            border:'3px solid var(--px-ink)', boxShadow:'inset 0 -5px 0 rgba(0,0,0,0.16)',
            display:'flex', alignItems:'center', justifyContent:'center',
            ...(locked ? { filter:'saturate(0.3) brightness(1.08)', opacity:0.7 } : null),
          }}>
            <TileArt mod={mod} size={58} bare />
          </div>
          {locked && <LockBadge size={30} style={{ position:'absolute', right:-6, bottom:-4 }} />}
        </div>
        {/* two lines' room for every title, so the rows line up */}
        <span style={{
          fontFamily:'var(--font-heading)', fontWeight:700, fontSize:titleSize(mod.title), lineHeight:1.15, minHeight:'2.3em', hyphens:'manual', overflowWrap:'anywhere',
          color:'var(--px-ink)', textAlign:'center', display:'flex', alignItems:'center', justifyContent:'center', opacity: locked ? 0.62 : 1,
        }}>{tileTitle(mod.title)}</span>
      </motion.button>
      {/* another level, once there is more than one to choose from */}
      {canPick && (
        <button className="px-btn px-btn--parch" onClick={() => onLevels(mod)}
          aria-label={tr(`${mod.title}: Level wählen`, `${mod.title}: pick a level`)}
          style={{ height:38, minWidth:56, padding:'0 8px', fontSize:15, gap:3, marginTop:'auto' }}>
          <PxStar size={14} /> {curLevel}
        </button>
      )}
    </motion.div>
  )
}

// Lumis Kleiderschrank, next to the album. Something new in it: a sparkle
// on the button and a little wiggle now and then — nothing more.
function WardrobeButton({ fresh, onClick, small }) {
  return (
    <motion.button className="px-btn px-btn--parch px-btn--icon" onClick={onClick} data-wardrobe-new={fresh ? '1' : undefined}
      aria-label={fresh ? tr('Tolubis Kleiderschrank, etwas Neues', "Tolubi's closet, something new") : tr('Tolubis Kleiderschrank', "Tolubi's closet")} title={tr('Tolubis Kleiderschrank', 'Tolubi’s closet')}
      animate={fresh ? { rotate: [0, 0, 0, 0, -8, 8, -5, 0] } : { rotate: 0 }}
      transition={fresh ? { duration: 2.6, repeat: Infinity } : { duration: 0.2 }}
      style={{ flexShrink:0, width: small ? 48 : 56, height: small ? 48 : 56, padding:0, position:'relative', overflow:'visible' }}>
      <img src={asset('sprites/emoji/custom/kleiderschrank.webp')} alt="" style={{ width: small ? 34 : 42, height: small ? 34 : 42 }} />
      {fresh && (
        <motion.span aria-hidden="true" animate={{ scale:[1, 1.25, 1] }} transition={{ duration:1.2, repeat:Infinity }}
          style={{ position:'absolute', right: small ? -4 : -8, top: small ? -7 : -8, width: small ? 22 : 26, height: small ? 22 : 26, borderRadius:'50%', background:'#ff5b8a', border: small ? '2px solid #fff' : '3px solid #fff',
            boxShadow:'0 2px 0 rgba(42,27,61,0.4)', display:'flex', alignItems:'center', justifyContent:'center', fontSize: small ? 12 : 14, lineHeight:1 }}>
          ✨
        </motion.span>
      )}
    </motion.button>
  )
}

// Lumi verwandelt sich, beside the wardrobe: who Lumi is. A new shape may
// be won: the same sign and wiggle as the wardrobe's, until it is chosen.
function ShapesButton({ owed, onClick, small }) {
  return (
    <motion.button className="px-btn px-btn--parch px-btn--icon" onClick={onClick} data-shapes-owed={owed ? '1' : undefined}
      aria-label={owed ? tr('Tolubi verwandeln, eine neue Figur wartet', 'Change Tolubi, a new character is waiting') : tr('Tolubi verwandeln', 'Change Tolubi')} title={tr('Tolubi verwandeln', 'Change Tolubi')}
      animate={owed ? { rotate: [0, 0, 0, 0, -8, 8, -5, 0] } : { rotate: 0 }}
      transition={owed ? { duration: 2.6, repeat: Infinity, delay: 1.3 } : { duration: 0.2 }}
      style={{ flexShrink:0, width: small ? 48 : 56, height: small ? 48 : 56, padding:0, position:'relative', overflow:'visible' }}>
      <ShapesIcon size={small ? 36 : 42} />
      {owed && (
        <motion.span aria-hidden="true" animate={{ scale:[1, 1.25, 1] }} transition={{ duration:1.2, repeat:Infinity }}
          style={{ position:'absolute', right: small ? -4 : -8, top: small ? -7 : -8, width: small ? 22 : 26, height: small ? 22 : 26, borderRadius:'50%', background:'#ff5b8a', border: small ? '2px solid #fff' : '3px solid #fff',
            boxShadow:'0 2px 0 rgba(42,27,61,0.4)', display:'flex', alignItems:'center', justifyContent:'center', fontSize: small ? 12 : 14, lineHeight:1 }}>
          ✨
        </motion.span>
      )}
    </motion.button>
  )
}

// The counters under the name on a narrow phone
const SMALL_CHIP = { minHeight:26, fontSize:15, gap:3, padding:'1px 6px 1px 4px' }

// A soft colour per world, so the rows are easy to tell apart
const WORLD_TINT = { zahlen: '#fff0c4', buchstaben: '#dcefff', denken: '#ebe3ff', gefuehle: '#ffe1ec', malen: '#e2f5d6' }

// The tile grid's columns. auto-fill alone left one or two tiles alone in a
// second row beside a wide empty band (seven games on an upright tablet:
// 5 + 2). Where the games need more than one row, they are spread evenly
// (4 + 3, 3 + 3) at the same tile size, the rows centred. A single row keeps
// auto-fill, as before.
const TILE_GRID = 'repeat(auto-fill, minmax(clamp(94px, 26vw, 118px), 1fr))'
function useBalancedColumns(n) {
  const ref = useRef(null)
  const [cols, setCols] = useState(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const rowW = el.clientWidth
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0
      const minTile = Math.min(118, Math.max(94, window.innerWidth * 0.26))
      const fit = Math.max(1, Math.floor((rowW + gap) / (minTile + gap)))
      const rows = Math.ceil(n / fit)
      if (rows <= 1) { setCols(null); return }
      // the tile as wide as auto-fill would make it
      const tile = (rowW - (fit - 1) * gap) / fit
      setCols(`repeat(${Math.ceil(n / rows)}, ${Math.floor(tile)}px)`)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [n])
  return [ref, cols]
}

// One world: a full-width row, its name to tap (Lumi says it), its games
function WorldRow({ world, mods, progress, onPlay, onLevels, offset, locked }) {
  const [gridRef, cols] = useBalancedColumns(mods.length)
  return (
    <section aria-label={world.label} style={{
      background: WORLD_TINT[world.id] ?? '#fffdf7', border:'3px solid var(--px-ink)', borderRadius:20,
      boxShadow:'0 5px 0 rgba(42,27,61,0.3)', padding:'12px clamp(8px,1.4vw,14px) 14px',
    }}>
      <button className="px-ribbon" onClick={() => narrate([line(`menue/welt-${world.id}`)])}
        aria-label={tr(`${world.label}-Welt vorlesen`, `Read aloud: ${world.label}`)}
        style={{ fontSize:18, padding:'4px 16px 6px', marginBottom:12, cursor:'pointer', border:'none' }}>
        {world.emoji} {world.label}
      </button>
      <div ref={gridRef} style={{ display:'grid', gridTemplateColumns: cols ?? TILE_GRID, justifyContent:'center', gap:'clamp(8px,1.2vw,12px)' }}>
        {mods.map((mod, i) => (
          <GameTile key={mod.id} mod={mod} p={progress[mod.id] ?? {}} index={offset + i} onPlay={onPlay} onLevels={onLevels} locked={locked(mod.id)} />
        ))}
      </div>
    </section>
  )
}

// ── Lumi's idea: the next game the learning plan picked ─────────────────────
// Today's plan (lib/learning.js planJourney): a due review to warm up, the
// game in progress, something new, another review, and a movement break in
// the middle. It is no longer a map to walk: Lumi just has the next idea,
// and after all of them a sticker for the album as a surprise.
function LumiIdea({ idea, move, plan, tileLevel, onPlay, onMove, onAlbum, stickers, narrow }) {
  const allDone = !idea && !move
  // The first idea of a day is a warm-up, one level below the game's tile, so
  // that the day starts with a success (lib/learning.js). The card says
  // which level it starts: it used to start a lower one without a word.
  const warmup = idea?.stop.kind === 'warmup' && idea.stop.level < tileLevel
  return (
    <div style={{
      display:'flex', alignItems:'center', justifyContent: narrow ? 'flex-start' : 'center', flexWrap: narrow ? 'nowrap' : 'wrap',
      gap:'clamp(8px,3vw,40px)', padding:'clamp(8px,2vw,20px) clamp(10px,3vw,16px) 0',
    }}>
      <div style={{ paddingTop: narrow ? 62 : 90, paddingLeft: narrow ? 4 : 0, flexShrink: 0, display:'flex', alignItems:'flex-end' }}>
        <div style={{ position:'relative', zIndex:1 }}>
          {/* i18n-ok: the name is the same in both languages */}
          <Critter art="lumi" size={narrow ? 92 : 170} mood={allDone ? 'dance' : 'idle'} talks label="Tolubi"
            wish={idea ? <TileArt mod={idea.mod} size={narrow ? 40 : 60} bare />
              : move ? <img src={journeyArt('move.png')} alt="" style={{ width: narrow ? 40 : 60, height: narrow ? 40 : 60, imageRendering:'pixelated' }} />
              : <Art art="⭐" size={narrow ? 34 : 52} />}
            wishSide="top" />
        </div>
      </div>
      <motion.div initial={{ scale:0.8, opacity:0 }} animate={{ scale:1, opacity:1 }} transition={{ type:'spring', stiffness:260, damping:18, delay:0.2 }}
        className="px-panel" style={{ padding: narrow ? '10px 12px' : '14px 18px', display:'flex', flexDirection:'column', alignItems:'center', gap:10, minWidth: narrow ? 0 : 280, flex: narrow ? '1 1 0' : undefined }}>
        {idea ? (<>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <TileArt mod={idea.mod} size={narrow ? 44 : 72} />
            <div style={{ fontFamily:'var(--font-heading)', fontWeight:700, fontSize: narrow ? 18 : 'clamp(20px,3vw,28px)', color:'var(--px-ink)', lineHeight:1.1 }}>
              {idea.mod.title}
              <div style={{ fontSize: narrow ? 14 : 16, fontWeight:600, lineHeight:1.2, marginTop:3, opacity:0.72 }}>
                {warmup ? tr(`Level ${idea.stop.level} zum Aufwärmen`, `Level ${idea.stop.level} to warm up`) : `Level ${idea.stop.level}`}
              </div>
            </div>
          </div>
          <button className="px-btn px-btn--green px-btn--lg" onClick={onPlay}
            aria-label={tr(`Tolubis Idee: ${idea.mod.title}, Level ${idea.stop.level}${warmup ? ' zum Aufwärmen' : ''}, spielen`, `Tolubi's idea: ${idea.mod.title}, level ${idea.stop.level}${warmup ? ' to warm up' : ''}, play`)} style={{ width:'100%' }}>
            <PxIcon name="play" size={22} /> {tr('Spielen!', 'Play!')}
          </button>
        </>) : move ? (<>
          {/* the games are played, the break is left: after it the chest opens */}
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <img src={journeyArt('move.png')} alt="" style={{ width: narrow ? 44 : 72, height: narrow ? 44 : 72, imageRendering:'pixelated' }} />
            <div style={{ fontFamily:'var(--font-heading)', fontWeight:700, fontSize: narrow ? 18 : 'clamp(20px,3vw,28px)', color:'var(--px-ink)', lineHeight:1.1 }}>
              {tr('Bewegungspause', 'Movement break')}
              <div style={{ fontSize: narrow ? 14 : 16, fontWeight:600, lineHeight:1.2, marginTop:3, opacity:0.72 }}>
                {tr('Danach geht die Schatzkiste auf', 'Then the treasure chest opens')}
              </div>
            </div>
          </div>
          <button className="px-btn px-btn--green px-btn--lg" onClick={onMove}
            aria-label={tr('Tolubis Idee: Bewegungspause, danach geht die Schatzkiste auf', "Tolubi's idea: movement break, then the treasure chest opens")} style={{ width:'100%' }}>
            <PxIcon name="play" size={22} /> {tr("Los geht's!", 'Let’s go!')}
          </button>
        </>) : (<>
          <div style={{ fontFamily:'var(--font-heading)', fontWeight:700, fontSize:'clamp(20px,3vw,26px)', color:'var(--px-ink)', textAlign:'center' }}>
            {tr('Alle Ideen geschafft!', 'All ideas done!')}
          </div>
          <button className="px-btn px-btn--gold px-btn--md" onClick={onAlbum} style={{ width:'100%' }}>
            <img src={journeyArt('album.png')} alt="" style={{ width:28, height:28, imageRendering:'pixelated' }} /> {tr('Mein Album', 'My album')}
          </button>
        </>)}
        {/* how many of today's ideas are played: a sticker waits at the end */}
        <div role="img" aria-label={tr(`${plan.done} von ${plan.total} Ideen gespielt, ${stickers} Sticker`, `${plan.done} of ${plan.total} ideas played, ${stickers} ${stickers === 1 ? 'sticker' : 'stickers'}`)}
          style={{ display:'flex', alignItems:'center', gap:6, minHeight:44 }}>
          {Array.from({ length: plan.total }, (_, i) => (
            <span key={i} className={`px-pip${i < plan.done ? ' px-pip--gold' : ''}`} style={{ width:16, height:16 }} />
          ))}
          <img src={journeyArt(allDone ? 'chest-open.png' : 'chest.png')} alt="" style={{ width:30, height:30, imageRendering:'pixelated' }} />
        </div>
      </motion.div>
    </div>
  )
}

// The child's name in the bar: whole, a little smaller where a long name
// would be cut ("Ch…" on a small phone); only below 11 px does it end in "…"
function FitName({ name }) {
  const ref = useRef(null)
  const [w, setW] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1024))
  useEffect(() => {
    const on = () => setW(window.innerWidth)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let f = Math.min(26, Math.max(18, w * 0.036))
    el.style.fontSize = `${f}px`
    while (el.scrollWidth > el.clientWidth + 1 && f > 11) { f -= 1; el.style.fontSize = `${f}px` }
  }, [name, w])
  return (
    <div ref={ref} className="px-title" style={{ fontSize:'clamp(18px,3.6vw,26px)', lineHeight:1.1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
      {name}!
    </div>
  )
}

// A child set up without typing a name is 'Kind' ('Kind 2' for a second
// one, ProfileScreen.jsx nextKidName). Shouted in the bar ('Kind!') it read
// like a telling-off: the bar leaves such a name out (the figure on the
// switch button already shows whose profile it is). In the English app it is
// 'Child'. Both count in both languages: a saved name stays as it is when the
// language is changed.
const isDefaultName = name => /^(Kind|Child)( \d+)?$/.test((name ?? '').trim())

// A phone in portrait: Lumi and the idea stack, a little smaller
function useNarrow(q = '(max-width: 600px)') {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(q).matches)
  useEffect(() => {
    const m = window.matchMedia?.(q)
    if (!m) return
    const on = () => setNarrow(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [q])
  return narrow
}

export default function HomeScreen() {
  const t = useT()
  const { state, dispatch } = useApp()
  const { profile: activeProfile, progress, streak, dailyMission, lastPlayed } = useProfile()
  const streakShown = useDayStreak() && streak.count >= 2
  const profile = activeProfile ?? { name: tr('Kind', 'Child'), avatar: '😊' }
  // false, true, or 'fullversion' (opened from a locked game: the parent
  // area goes to its "Vollversion" part)
  const [showParent, setShowParent] = useState(false)
  const [showSwitcher, setShowSwitcher] = useState(false)
  const [pickerMod, setPickerMod]       = useState(null)
  const [offline, setOffline]           = useState(false)
  const offlineRef = useFocusTrap(offline, { onEscape: () => setOffline(false) })
  const narrow = useNarrow()
  // a phone held sideways: little height (the time-is-up card lies flat)
  const flat = useNarrow('(max-height: 500px)')

  const day = dailyMission ?? {}

  // Games the parents switched off don't show anywhere here
  const hiddenKey = (activeProfile?.hiddenGames ?? []).join()
  const shown = useMemo(() => visibleModules(activeProfile), [hiddenKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // The free version: the games of the full version are shown, locked
  const fullVersion = state.fullVersion
  const locked = id => isLocked(id, fullVersion)

  // Lumi's idea: the next game of today's plan; with the plan played
  // through, a game the child would like next (age and progress)
  const journey = activeProfile?.journey
  const planned = nextIdea(journey)
  const picks = useMemo(() => recommend({
    progress, profile: activeProfile, lastPlayed,
    playedToday: day.playedIds ?? [], fullVersion,
  }), [activeProfile?.id, hiddenKey, fullVersion?.key, fullVersion?.revokedAt]) // eslint-disable-line react-hooks/exhaustive-deps
  // (a stored plan with a locked game is planned again: AppContext; never shown)
  const idea = planned?.mod && !locked(planned.mod.id) ? planned : null
  const moveIdx = idea ? -1 : pendingMove(journey)
  const gameStops = (journey?.stops ?? []).map((st, i) => [st, i]).filter(([st]) => st.moduleId)
  const plan = { total: gameStops.length, done: gameStops.filter(([, i]) => (journey?.done ?? []).includes(i)).length }

  // every world that has a game left in it, its games in learning order
  // (the free version: the games the child can play first in each row)
  const worlds = WORLDS.map(w => ({ world: w, mods: sortForAge(shown.filter(m => m.world === w.id), activeProfile).sort((a, b) => locked(a.id) - locked(b.id)) }))
    .filter(w => w.mods.length)

  const totalStarsCount = Object.values(progress)
    .reduce((sum, p) => sum + Object.values(p?.levelStars ?? {}).reduce((a, b) => a + (b ?? 0), 0), 0)

  const starsText = tr(`${totalStarsCount} Sterne`, `${totalStarsCount} ${totalStarsCount === 1 ? 'star' : 'stars'}`)

  // Daily time limit (parent area)
  const limitMin = state.settings?.dailyLimitMin ?? 0
  const timeUp = limitMin > 0 && todayMs(activeProfile) >= limitMin * 60000

  // Greeting — once per app open and child
  // A child from before Lumi's shapes is offered the free first choice once
  // per app open: after the home screen was there for a moment, the ring
  // opens by itself. Leaving it keeps the chick for now and the sign on
  // the shapes button in the bar stays; closed twice, it no longer opens by itself.
  useEffect(() => {
    if (!activeProfile || !offerFirstByItself(activeProfile) || offeredFirst.has(activeProfile.id) || timeUp) return
    const id = setTimeout(() => {
      offeredFirst.add(activeProfile.id)
      stopNarration()
      dispatch({ type:'NAVIGATE', payload:'shapes' })
    }, 1500)
    return () => clearTimeout(id)
  }, [activeProfile?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!activeProfile || greeted.has(activeProfile.id)) return
    greeted.add(activeProfile.id)
    const id = setTimeout(() => {
      if (timeUp) return
      narrate(greetingParts({ lastPlayed, idea }))
    }, 800)
    return () => clearTimeout(id)
  }, [activeProfile?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Time is up: Lumi says so, kindly
  useEffect(() => {
    if (!timeUp) return
    const id = setTimeout(() => narrate([line('menue/spielzeit-vorbei')]), 600)
    return () => clearTimeout(id)
  }, [timeUp])

  // Lumi's ideas and the recommended games start without waiting, even offline
  useEffect(() => {
    const idle = window.requestIdleCallback ?? (cb => setTimeout(cb, 2500))
    const cancel = window.cancelIdleCallback ?? clearTimeout
    const id = idle(() => {
      (journey?.stops ?? []).forEach(st => st.moduleId && prefetchGame(st.moduleId))
      picks.forEach(({ mod }) => prefetchGame(mod.id))
    })
    return () => cancel(id)
  }, [journey?.date, picks]) // eslint-disable-line react-hooks/exhaustive-deps

  const startModule = (mod, level, journeyStop) => {
    // a locked game: the reducer shows "Dieses Spiel schläft noch" instead
    if (locked(mod.id)) {
      stopNarration()
      dispatch({ type:'START_GAME', payload:{ moduleId: mod.id, level: 1 } })
      return
    }
    // Without a connection a game's code may still be saved for offline play
    // (public/sw.js): try it, and only if it isn't there say so — the page
    // used to reload silently and then show "Fehler im Spiel".
    if (navigator.onLine === false && !isGameLoaded(mod.id)) {
      ensureGame(mod.id).then(() => startModule(mod, level, journeyStop), () => {
        setOffline(true)
        narrate([line('menue/internet-spiel')])
      })
      return
    }
    // the greeting ran on into the game (it ended after the game was shown)
    stopNarration()
    const p = progress[mod.id] ?? { currentLevel:1 }
    dispatch({ type:'START_GAME', payload:{ moduleId: mod.id, level: level ?? p.currentLevel ?? 1, journeyStop } })
  }
  const playIdea = () => idea && startModule(idea.mod, idea.stop.level, idea.idx)
  const startMove = () => { stopNarration(); startStop(dispatch, journey, moveIdx) }
  // a locked game tapped: the game of the same world the child can play instead
  const lockedWorld = state.lockedGame ? MODULE_BY_ID[state.lockedGame]?.world : null
  const lockedAlt = lockedWorld ? shown.find(m => m.world === lockedWorld && !locked(m.id)) ?? null : null
  const openAlbum = () => { stopNarration(); dispatch({ type:'NAVIGATE', payload:'album' }) }
  const stickers = (activeProfile?.stickers ?? []).length
  // Lumis Kleiderschrank: the one sign on its button when something new waits
  const newWear = activeProfile ? unseenItems(activeProfile, profileWardrobeStars(activeProfile)).length : 0
  const openWardrobe = () => { stopNarration(); dispatch({ type:'NAVIGATE', payload:'wardrobe' }) }
  // Lumi verwandelt sich: a new shape that may be won now
  // (the free first choice of a child from before the shapes counts too)
  const shapeOwed = activeProfile ? firstChoiceOwed(activeProfile) || shapesOwed(activeProfile, profileWardrobeStars(activeProfile)) > 0 : false
  const openShapes = () => { stopNarration(); dispatch({ type:'NAVIGATE', payload:'shapes' }) }

  return (
    // overflow-x clip, not hidden: hidden made this div a scroll container,
    // and the sticky HUD stuck to it instead of the window — it scrolled away.
    <div className="home-bg" style={{ minHeight:'100dvh', display:'flex', flexDirection:'column', position:'relative', overflowX:'clip', isolation:'isolate' }}>

      {/* ── A living meadow behind everything: the sun and the clouds can be tapped ── */}
      <div style={{ position:'fixed', inset:0, zIndex:-1 }}>
        <Scene theme="meadow" interactive />
      </div>

      {/* ── HUD ── */}
      {/* on a phone the buttons are 48 px (a child's finger needs that
          much) and closer together; the music switch stays out of the bar
          there, or the name had no room left (music on/off is also in the
          parents' area under 'Ton', and in every game's bar) */}
      {/* (the child's picture draws its figure larger than the frame, cut
          by it: the bar starts far enough in that the figure's box stays on
          the screen; 4 px are the button's own edge) */}
      <HudBar className="hud-home" style={{ position:'sticky', top:0, zIndex:20, ...(narrow ? { gap:6, paddingLeft: Math.max(8, childOverhang(activeProfile, 36) - 4), paddingRight:8 } : null) }}>
        <button
          className="px-btn px-btn--parch"
          onClick={() => setShowSwitcher(true)}
          style={{ width: narrow ? 48 : 56, height: narrow ? 48 : 56, padding:0, lineHeight:1, flexShrink:0, overflow:'hidden' }}
          title={tr('Profil wechseln', 'Switch profile')}
          aria-label={tr('Profil wechseln', 'Switch profile')}
        >{/* the child's picture: its own Lumi, in its shape and clothes */}
          <ChildLumi profile={activeProfile} size={narrow ? 36 : 46} /></button>
        <div style={{ minWidth:0, flex:1 }}>
          {/* the greeting only where it fits whole (on a phone it was cut to
              "Guten Na…"; a child who cannot read needs only its name) */}
          <div className="px-title hud-hide-sm" style={{ fontSize:'clamp(14px,2.4vw,16px)', lineHeight:1.2, letterSpacing:0, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', textShadow:'-1px -1px 0 var(--px-ink), 1px -1px 0 var(--px-ink), -1px 1px 0 var(--px-ink), 1px 2px 0 var(--px-ink)' }}>
            {timeGreeting(t)}{isDefaultName(profile.name) ? '!' : ','}
          </div>
          {!isDefaultName(profile.name) && <FitName name={profile.name} />}
          {/* A narrow phone has no room for the counters beside the name
              (the greeting and the stars were simply left out there): they
              sit under it, a little smaller. */}
          <div className="hud-only-sm">
            <div style={{ display:'flex', flexWrap:'wrap', gap:4, marginTop:4 }}>
              <div className="px-chip" aria-label={starsText} style={SMALL_CHIP}>
                <PxStar size={16} /> {totalStarsCount}
              </div>
              {streakShown && (
                <div className="px-chip" aria-label={tr(`${streak.count} Tage in Folge`, `${streak.count} days in a row`)} style={SMALL_CHIP}>
                  <span className="px-chip-icon" style={{ width:16, height:16, fontSize:14, lineHeight:'16px', textAlign:'center' }}>🔥</span> {streak.count}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="px-chip hud-hide-sm" title={tr('Gesammelte Sterne', 'Stars collected')} aria-label={starsText} style={{ flexShrink:0 }}>
          <PxStar size={22} /> {totalStarsCount}
        </div>
        {/* the streak from day two on (not in the USA: lib/dayStreak.js) */}
        {streakShown && (
          <div className="px-chip hud-hide-sm" title={tr('Tage in Folge gespielt', 'Days played in a row')} aria-label={tr(`${streak.count} Tage in Folge`, `${streak.count} days in a row`)} style={{ flexShrink:0 }}>
            <span className="px-chip-icon" style={{ fontSize:18, lineHeight:'22px', textAlign:'center' }}>🔥</span> {streak.count}
          </div>
        )}
        {/* with the day's time used up, Lumi rests: no album, wardrobe or
            shapes either (they kept a child busy past the parents' limit) */}
        {!timeUp && (<>
        <button className="px-btn px-btn--parch px-btn--icon" onClick={openAlbum}
          aria-label={tr(`Mein Album, ${stickers} Sticker`, `My album, ${stickers} ${stickers === 1 ? 'sticker' : 'stickers'}`)} title={tr('Mein Album', 'My album')} style={{ flexShrink:0, width: narrow ? 48 : 56, height: narrow ? 48 : 56, padding:0 }}>
          <img src={journeyArt('album.png')} alt="" style={{ width: narrow ? 30 : 36, height: narrow ? 30 : 36, imageRendering:'pixelated' }} />
        </button>
        <WardrobeButton fresh={newWear > 0} onClick={openWardrobe} small={narrow} />
        <ShapesButton owed={shapeOwed} onClick={openShapes} small={narrow} />
        </>)}
        {!narrow && <MusicButton />}
        <button
          className="px-btn px-btn--wood px-btn--icon"
          onClick={() => setShowParent(true)}
          title={tr('Elternbereich', 'Parent area')}
          aria-label={tr('Elternbereich', 'Parent area')}
          style={{ fontSize:24, flexShrink:0 }}
        >
          ⚙️
        </button>
      </HudBar>

      {state._saveFailed && (
        <div role="status" className="px-panel" style={{ margin:'10px auto 0', padding:'6px 12px', maxWidth:620, fontSize:15, fontWeight:700, color:'var(--px-ink)', background:'#ffe3c2' }}>
          {tr('⚠️ Der Spielstand kann gerade nicht gespeichert werden. Eltern: bitte im Elternbereich nachsehen.', '⚠️ Progress can’t be saved right now. Parents: please check the parent area.')}
        </div>
      )}

      {timeUp ? (
        // ── Daily time is up ──
        // (a phone held sideways: Lumi beside the words, so all of it fits without scrolling)
        <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding: flat ? '8px 16px' : 24 }}>
          <div className="px-panel" data-timeup style={{ maxWidth: flat ? 620 : 440, width:'100%', padding: flat ? '12px 18px' : '24px 20px', textAlign:'center', display:'flex', flexDirection: flat ? 'row' : 'column', alignItems:'center', gap: flat ? 18 : 14 }}>
            <LumiCharacter mood="sleepy" size={flat ? 104 : 120} />
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap: flat ? 8 : 14 }}>
              <div style={{ fontFamily:'var(--font-heading)', fontSize: flat ? 24 : 28, fontWeight:700, color:'var(--px-ink)' }}>
                {tr('Für heute ist Schluss!', 'That’s all for today!')}
              </div>
              <div style={{ fontSize: flat ? 16 : 17, fontWeight:600, color:'var(--text-secondary)', lineHeight:1.4 }}>
                {tr('Tolubi ruht sich jetzt aus. Morgen spielen wir weiter!', 'Tolubi is taking a rest now. We’ll play again tomorrow!')}
              </div>
              <button className="px-btn px-btn--gold px-btn--md"
                onClick={() => narrate([line('menue/spielzeit-vorbei')])}>
                {tr('🔊 Nochmal hören', '🔊 Hear it again')}
              </button>
            </div>
          </div>
        </div>
      ) : (<>
        <LumiIdea idea={idea} move={moveIdx !== -1} onMove={startMove} plan={plan} tileLevel={idea ? progress[idea.mod.id]?.currentLevel ?? 1 : 1} onPlay={playIdea} onAlbum={openAlbum} stickers={stickers} narrow={narrow} />

        {/* ── The worlds, one row each ── */}
        <div style={{
          display:'flex', flexDirection:'column', gap:'clamp(14px,2.4vw,22px)',
          padding:'clamp(18px,3vw,30px) clamp(10px,2.5vw,28px) clamp(28px,4vw,44px)',
          maxWidth:1100, width:'100%', alignSelf:'center',
        }}>
          {worlds.map(({ world, mods }, wi) => (
            <WorldRow key={world.id} world={world} mods={mods} progress={progress} locked={locked}
              offset={wi * 3} onPlay={m => startModule(m)} onLevels={setPickerMod} />
          ))}
        </div>
      </>)}

      {offline && (
        <div className="px-backdrop" onClick={() => setOffline(false)}>
          <div ref={offlineRef} className="px-panel" role="alertdialog" aria-modal="true" aria-label={tr('Keine Internetverbindung', 'No internet connection')} onClick={e => e.stopPropagation()}
            style={{ maxWidth:400, width:'100%', padding:'22px 18px', textAlign:'center', display:'flex', flexDirection:'column', alignItems:'center', gap:12 }}>
            <LumiCharacter mood="thinking" size={96} />
            <div style={{ fontFamily:'var(--font-heading)', fontSize:24, fontWeight:700, color:'var(--px-ink)' }}>{tr('Keine Internetverbindung', 'No internet connection')}</div>
            <div style={{ fontSize:17, fontWeight:600, color:'var(--text-secondary)' }}>
              {tr('Tolubi braucht Internet, um dieses Spiel zu holen. Tolubi wartet auf dich!', 'Tolubi needs the internet to get this game. Tolubi is waiting for you!')}
            </div>
            <button className="px-btn px-btn--green px-btn--md" onClick={() => setOffline(false)}>{tr('Alles klar', 'Got it')}</button>
          </div>
        </div>
      )}

      {state.lockedGame && !showParent && (
        <LockedGame moduleId={state.lockedGame} flat={flat} alt={lockedAlt}
          onPlayAlt={() => { dispatch({ type:'LOCKED_CLOSE' }); startModule(lockedAlt) }}
          onClose={() => dispatch({ type:'LOCKED_CLOSE' })}
          onParents={() => { dispatch({ type:'LOCKED_CLOSE' }); setShowParent('fullversion') }} />
      )}

      {showParent && (
        <ErrorBoundary moduleId="parent" onHome={() => setShowParent(false)} onRetry={() => setShowParent(false)}>
          <Suspense fallback={<div className="px-backdrop"><LumiCharacter size={96} /></div>}>
            <ParentScreen focus={showParent === 'fullversion' ? 'fullversion' : null} onClose={() => setShowParent(false)} />
          </Suspense>
        </ErrorBoundary>
      )}
      {showSwitcher && <ProfileSwitcher onClose={() => setShowSwitcher(false)} />}
      {pickerMod && (
        <LevelPicker
          mod={pickerMod}
          title={pickerMod.title}
          progress={progress[pickerMod.id]}
          maxLevel={MAX_LEVELS[pickerMod.id] ?? 10}
          onPick={level => {
            setPickerMod(null)
            startModule(pickerMod, level)
          }}
          onClose={() => setPickerMod(null)}
        />
      )}
    </div>
  )
}
