import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApp, todayMs, profileWardrobeStars } from '../AppContext.jsx'
import { PxStar, PxIcon } from '../components/PixelUI.jsx'
import Confetti from '../components/Confetti.jsx'
import TileArt from '../components/TileArt.jsx'
import { Scene, Critter, Art } from '../components/play/index.js'
import { sfx } from '../sfx.js'
import { afterNarration, lastSaid, narrate, stopNarration } from '../narrator.js'
import { sayCount, sayNumber } from '../tts.js'
import { tr } from '../lib/lang.js'
import { starsFor } from '../lib/score.js'
import { journeyArt } from '../lib/assets.js'
import { startStop } from '../lib/journeyNav.js'
import { nextStopIndex } from '../lib/learning.js'
import { STICKER_BY_EMOJI } from '../lib/stickers.js'
import { MODULE_BY_ID } from '../modules.js'
import { LINES, line } from '../lib/lumiLines.js'
import { ITEM_BY_ID } from '../lib/wardrobe.js'
import { asset } from '../lib/assets.js'
import { ThingPic } from './WardrobeScreen.jsx'
import { shapesOwed, shapesToCome } from '../lib/shapes.js'
import { useDayStreak } from '../lib/dayStreak.js'
import { ShapeFigure } from '../components/ShapeFigure.jsx'

// One star means the level is done — the texts say so. Whether the next
// level is announced is decided below (`opened`).
const PERFECT = tr('Perfekt!', 'Perfect!')
const MESSAGES = {
  3: [tr('Fantastisch!', 'Fantastic!'), tr('Super gemacht!', 'Great job!'), PERFECT],
  2: [tr('Sehr gut gemacht!', 'Very well done!'), tr('Klasse!', 'Awesome!'), tr('Toll gemacht!', 'Nicely done!')],
  1: [tr('Gut geübt!', 'Good practice!'), tr('Geschafft!', 'You did it!'), tr('Weiter so!', 'Keep it up!')],
  0: [tr('Nicht aufgeben!', 'Don’t give up!'), tr('Du schaffst das!', 'You can do it!'), tr('Gleich klappt es!', 'You’ll get it soon!')],
}
// Lumi's recorded praise (lib/lumiLines.js); after a round without a star
// the encouragement below says enough
// a sentence not recorded yet is left out (Lumi's wardrobe)
const optional = key => (LINES[key] ? line(key) : null)
const praise = s => (s >= 1 ? line(`rueckmeldung/richtig-${1 + Math.floor(Math.random() * 9)}`) : null)
// A level's end is praised once. Some games praise the last answer or the
// win themselves ("Klasse!"), and a few seconds later this screen said
// "Klasse!" again, now and then with the very same recording. When praise
// was the last thing Lumi said, this screen goes straight on to its news.
const PRAISE_CLIP = /rueckmeldung\/(richtig|drangeblieben)-/
const PRAISED_MS = 15000
const justPraised = () => { const s = lastSaid(); return PRAISE_CLIP.test(s.src ?? '') && Date.now() - s.at < PRAISED_MS }

const NO_FRACTION = new Set(['coloring', 'maze'])
// Friends who come to the party when it went well
const FRIENDS = ['🐻', '🐰', '🐸', '🐧', '🦔', '🐢', '🐼', '🐨', '🦉', '🐞']
// After this much play today, Lumi suggests the movement break
const MOVE_AFTER_MS = 10 * 60 * 1000

/**
 * The end of a level is a little party, not a report card: Lumi dances,
 * friends come along when it went well, confetti. Then one clear way on —
 * Lumi's next idea from today's plan, the next level, or a bit more
 * practice (lib/learning.js) — and now and then a surprise: the movement
 * break after a while of playing, a sticker for the album when all of
 * today's ideas are played.
 */
export default function ResultsScreen() {
  const { state, dispatch } = useApp()
  const { gameResult } = state
  const profile = state.profiles[state.activeProfileId]
  const stars       = gameResult?.stars        ?? 0
  const score       = gameResult?.score        ?? 0
  const total       = gameResult?.total        ?? 0
  const moduleId    = gameResult?.moduleId     ?? 'numbers'
  const level       = gameResult?.level        ?? 1
  const nextLevel      = gameResult?.nextLevelNum   ?? null
  const justCompleted  = gameResult?.justCompleted  ?? false
  const masteredWell   = gameResult?.masteredWell   ?? false
  const isFirstPass    = gameResult?.isFirstPass    ?? false
  const streakCount    = useDayStreak() ? gameResult?.streakCount ?? 0 : 0
  // this round's stars unlocked something in Lumi's wardrobe (lib/wardrobe.js)
  const newWear        = (gameResult?.newWear ?? []).map(id => ITEM_BY_ID[id]).filter(Boolean)
  // a new shape for Lumi may be won now (lib/shapes.js): it comes first,
  // the wardrobe's new thing keeps its sign on the home screen
  const newShape       = !!gameResult?.newShape && shapesOwed(profile, profileWardrobeStars(profile)) > 0
  // a new shape not chosen yet is THE moment of every results screen until
  // it is chosen (the first time it is new, later it is still waiting) --
  // but not after a round without a star: there the one message is "try
  // again" with one big button. A big golden present above "Gleich klappt
  // es!" read as a reward for failing and drew the tap away from "Nochmal";
  // the present waits on the home screen (its sign on Lumi's shape button)
  // and comes back here after the next round with a star.
  const shapeNews      = stars >= 1 && shapesOwed(profile, profileWardrobeStars(profile)) > 0
  // what Lumi suggests next (lib/learning.js): the next level, the same one
  // to practise, or the one before
  const suggested      = gameResult?.suggestedLevel ?? nextLevel ?? level
  const practise       = suggested === level && (gameResult?.ratio ?? 1) < 0.6
  const easier         = suggested < level
  // The child is following Lumi's ideas for today: this game was started
  // from the idea, so the next idea is the big button. A game picked from
  // its tile goes on with its own next level (the big button used to lead
  // into another game whenever the tile's game happened to be on the plan).
  const onPlan         = !!gameResult?.journey?.followed

  // Today's plan after this game: the next idea, the movement break, the sticker
  const journey = profile?.journey
  const done = journey?.done ?? []
  const nextGame = (journey?.stops ?? []).findIndex((st, i) => st.moduleId && !done.includes(i) && st.moduleId !== moduleId)
  const moveIdx = (journey?.stops ?? []).findIndex((st, i) => st.kind === 'move' && !done.includes(i))
  const planDone = journey && nextStopIndex(journey) === -1
  // The break is due after a long time playing, whoever chose the game; as
  // the next idea of the day only for a child who is following the ideas
  // (after a game picked from its tile the big button stays with that game)
  const moveNow = moveIdx !== -1 && (todayMs(profile) >= MOVE_AFTER_MS || (onPlan && (nextStopIndex(journey) === moveIdx || nextGame === -1)))
  const nextMod = nextGame !== -1 ? MODULE_BY_ID[journey.stops[nextGame].moduleId] : null

  // All of today's ideas played: the sticker comes out of the chest, here
  const [sticker, setSticker] = useState(null)
  useEffect(() => {
    if (planDone && !journey.chest) dispatch({ type: 'OPEN_CHEST' })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (planDone && journey.chest && STICKER_BY_EMOJI[journey.chest] && !sticker) setSticker(journey.chest)
  }, [journey?.chest]) // eslint-disable-line react-hooks/exhaustive-deps
  const [freshSticker] = useState(() => planDone && !journey?.chest)

  // With the day's play time used up (parent area) the way leads home,
  // where Lumi says goodbye for today
  const limitMin = state.settings?.dailyLimitMin ?? 0
  const timeUp = limitMin > 0 && todayMs(profile) >= limitMin * 60000

  // What Lumi proposes for this game (lib/learning.js, the same rule that
  // sets the level on the game's tile):
  //   again     no star: the same level once more
  //   easier    two very hard rounds: the level before
  //   practise  fewer than 60 % right at the first try: the same level
  //   next      otherwise the next level (null after the last one)
  // A level with a star always opens the next one in the level picker; it
  // is proposed here only after a round that went well.
  const proposal = stars === 0 ? 'again' : easier ? 'easier' : practise ? 'practise' : nextLevel ? 'next' : null
  const upTo = Math.max(suggested, level + 1)
  // "Level 3 ist offen!" is said and shown only when it is news (this level
  // had no star before) and the big button leads there. It used to stand
  // over a lone "Nochmal üben", and over a big button to another game when
  // the day's plan went on elsewhere.
  const planLeads = moveNow || (onPlan && !!nextMod)
  const opened = isFirstPass && proposal === 'next' && upTo === nextLevel && !timeUp && !planLeads

  // "7 von 7 richtig" next to one star was a contradiction: the line counts
  // what the stars count (answers right on the first try) and is left out
  // for games that rate otherwise (Memo by moves, the maze by dragon hits)
  // and for free painting, where nothing is right or wrong.
  // Only as good news, too: "0 von 5" under "Geschafft!" read as "nothing
  // right" (the first-try numbers stay in the parents' learning report).
  const showFraction = total > 0 && score * 2 >= total && starsFor(score, total) === stars && !NO_FRACTION.has(moduleId)

  // Chosen once: picked during render, the heading changed when the
  // buttons appeared ("Du schaffst das!" → "Nicht aufgeben!")
  const msg = useMemo(() => {
    if (justCompleted) return masteredWell ? tr('Du bist ein Meister!', 'You’re a champion!') : tr('Alle Level geschafft!', 'All levels finished!')
    if (opened) return tr(`Level ${nextLevel} ist offen!`, `Level ${nextLevel} is open!`)
    // "Perfekt!" stood over "7 von 8": only when everything was right
    const list = MESSAGES[Math.max(0, Math.min(3, stars))].filter(m => m !== PERFECT || !(total > 0) || score >= total)
    return list[Math.floor(Math.random() * list.length)]
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const friends = useMemo(() => {
    // (none beside a new shape for Lumi: animals there looked like more to choose)
    if (shapeNews) return []
    const pool = [...FRIENDS].sort(() => Math.random() - 0.5)
    return pool.slice(0, stars >= 3 ? 2 : stars >= 2 ? 1 : 0)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (lv) => dispatch({ type: 'START_GAME', payload: { moduleId, level: lv } })
  const home = () => dispatch({ type: 'NAVIGATE', payload: 'home' })
  const toStop = idx => { if (!startStop(dispatch, journey, idx)) home() }

  // One clear main button per situation, plus a small way home
  const ideaBtn = nextMod && { label: nextMod.title, art: nextMod, onClick: () => toStop(nextGame) }
  const moveBtn = moveNow && { label: tr('Bewegungspause!', 'Movement break!'), icon: '🤸', onClick: () => toStop(moveIdx) }
  const levelBtn = proposal === 'again' ? { label: tr('Nochmal', 'Again'), icon: '🔄', onClick: () => go(level) }
    : proposal === 'easier' ? { label: tr(`Leichter: Level ${suggested}`, `Easier: Level ${suggested}`), icon: '🌱', onClick: () => go(suggested) }
    : proposal === 'practise' ? { label: tr('Nochmal üben', 'Practice again'), icon: '💪', onClick: () => go(level) }
    : proposal === 'next' ? { label: tr(`Weiter: Level ${upTo}`, `Next: Level ${upTo}`), play: true, onClick: () => go(upTo) }
    : { label: tr('Nochmal', 'Again'), icon: '🔄', onClick: () => go(level) }   // the last level: once more
  // "…or play the easier level", Lumi says after a round without a star
  const easierToo = proposal === 'again' && level > 1
  const main = timeUp ? { label: tr('Zur Startseite', 'Home screen'), icon: '🏠', onClick: home }
    : moveBtn || (onPlan && ideaBtn) || levelBtn || ideaBtn || { label: tr('Zur Startseite', 'Home screen'), icon: '🏠', onClick: home }
  // Beside a new shape for Lumi only its present, the main button and 🏠:
  // with the wardrobe's present and four word buttons as well the card held
  // seven things to tap, for a child who cannot read them.
  const secondary = timeUp || shapeNews ? [] : [
    levelBtn !== main && levelBtn,
    easierToo && { label: tr(`Leichter: Level ${level - 1}`, `Easier: Level ${level - 1}`), icon: '🌱', onClick: () => go(level - 1) },
    stars >= 1 && levelBtn?.onClick && !/Nochmal|again/i.test(levelBtn.label) && { label: tr('Nochmal', 'Again'), icon: '🔄', onClick: () => go(level) },
    ideaBtn && ideaBtn !== main && ideaBtn,
  ].filter(Boolean)
  // the lowest phones held sideways: one of them, the last row was below the edge
  if (typeof window !== 'undefined' && window.innerHeight < 345 && window.innerWidth > window.innerHeight) secondary.splice(1)

  const [showButtons, setShowButtons] = useState(false)
  useEffect(() => {
    const b = setTimeout(() => setShowButtons(true), 1100)
    return () => clearTimeout(b)
  }, [])

  useEffect(() => {
    const tm = setTimeout(() => {
      if (stars >= 3)      sfx.complete()
      else if (stars >= 1) sfx.correct()
    }, 350)
    // The praise, then what is new. Lumi says what the heading says and
    // what the big button does, nothing else.
    const news = []
    if (justCompleted) news.push(line(masteredWell ? 'ergebnis/meister' : 'ergebnis/alle-level'))
    else if (opened) news.push(line('ergebnis/level-offen'))
    if (levelBtn && levelBtn === main && !justCompleted) {
      if (proposal === 'again') {
        // no recording (a number in the sentence): silent for now, the narrator skips it
        if (score > 0) news.push({ text: tr(`Du hattest schon ${sayCount(score, 'Aufgabe', 'f')} richtig.`, `You already got ${sayNumber(score)} right.`) })
        news.push(line(easierToo ? 'ergebnis/nochmal-leichter' : 'ergebnis/nochmal'))
      } else if (proposal === 'easier') news.push(line('ergebnis/leichter'))
      else if (proposal === 'practise') news.push(line('ergebnis/ueben'))
    }
    // not recorded yet: skipped while missing
    // a new shape (also one still waiting) is the one present on the screen;
    // the wardrobe's new thing waits with its sign on the home screen (two
    // presents and two "tippe auf das Geschenk" were one too many)
    const shapeLine = shapeNews ? optional('gestalt/neu') : null
    if (shapeLine) news.push(shapeLine)
    const wearNews = newWear.length && !shapeNews ? optional('schrank/neu') : null
    if (wearNews) news.push(wearNews)
    if (freshSticker) news.push(line('ergebnis/sticker-tag'))
    else if (main === moveBtn) news.push(line('ergebnis/bewegen'))
    else if (main === ideaBtn) news.push(line('ergebnis/noch-eine-idee'))
    const stop = afterNarration(() => {
      narrate([
        justPraised() ? null : praise(stars),
        ...news.map((part, i) => ({ ...part, gap: i === 0 ? 250 : 150 })),
      ])
    }, { minMs: 900 })
    return () => { clearTimeout(tm); stop(); stopNarration() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const lumiMood = stars >= 2 || newWear.length || shapeNews ? 'dance' : stars >= 1 ? 'happy' : 'idle'
  // A phone held sideways: the party stands beside the card, and Lumi (in
  // what it wears from the wardrobe) can be big there; above the card it
  // was about 45 px tall
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const sideways = vw > vh && vh < 500
  // Beside the card (440 wide: its buttons in rows of two, not stacked and
  // too high) the party gets what is left, at least 170. It had vw - 520: on
  // a small phone sideways (568 px) a 48 px sliver with a 20 px Tolubi and
  // the shapes sticking out of the present.
  // the music button sits in the top right corner (App.jsx, 48 px at 12/12):
  // where there is room the card keeps clear of it (below 640 px the card
  // needs the width more: there it only touches the corner)
  const musicRoom = sideways && vw >= 640 ? 52 : 0
  const partyRoom = vw - 32 - 8 - 440 - musicRoom
  const shapeW = Math.max(170, Math.min(330, partyRoom))
  const lumiSize = sideways
    ? (shapeNews ? Math.min(120, Math.round(vh * 0.3)) : Math.max(60, Math.min(170, Math.round(vh * 0.42), Math.round((partyRoom - 40) / 2.2))))
    : Math.min(150, Math.round(vh * 0.16))

  // A phone held sideways is lower than the party and the card together:
  // they shrink to fit instead of scrolling (the buttons were below the
  // edge after a perfect level). The margin takes back the room the
  // smaller picture no longer needs.
  const fitRef = useRef(null)
  const [fit, setFit] = useState({ scale: 1, need: 0 })
  useLayoutEffect(() => {
    const el = fitRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      // 8 px to spare: the buttons grow back as the card shrinks (tapH)
      const room = window.innerHeight - 2 * parseFloat(getComputedStyle(el.parentElement).paddingTop || 0) - 8
      const need = el.offsetHeight
      const scale = need > room ? Math.max(0.6, room / need) : 1
      setFit(f => (f.scale === scale && f.need === need ? f : { scale, need }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure) }
  }, [])
  // 52 px buttons at 0.83 were 43 px: below 0.85 they grow back to 45 px on screen
  const tapH = fit.scale < 0.85 ? { minHeight: Math.ceil(45 / fit.scale), minWidth: Math.ceil(45 / fit.scale) } : undefined
  const tight = sideways && shapeNews ? { paddingInline: 14 } : undefined
  const mainBtn = (
    <button className={`px-btn ${shapeNews ? 'px-btn--parch px-btn--md' : 'px-btn--green px-btn--lg'}`} onClick={main.onClick} data-main style={{ width: shapeNews ? 'auto' : '100%', whiteSpace: 'normal', ...tapH, ...tight }}>
      {main.art ? <TileArt mod={main.art} size={36} bare /> : main.play ? <PxIcon name="play" size={22} /> : main.icon} {main.label}
    </button>
  )

  return (
    <div style={{
      minHeight: '100dvh', isolation: 'isolate', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: 'clamp(12px,3dvh,32px) 16px', position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ position: 'fixed', inset: 0, zIndex: -1 }}>
        <Scene theme={MODULE_BY_ID[moduleId]?.scene ?? 'meadow'} />
      </div>
      {(stars >= 2 || sticker) && <Confetti count={stars === 3 || sticker ? 60 : 28} yFrom="-5vh" yTo="110vh" />}

      <div ref={fitRef} style={{
        position: 'relative', zIndex: 1, width: '100%', display: 'flex', flexDirection: sideways ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: sideways ? 8 : 0, boxSizing: 'border-box', paddingRight: musicRoom,
        ...(fit.scale < 1 ? { transform: `scale(${fit.scale})`, marginBlock: -Math.ceil(fit.need * (1 - fit.scale) / 2) } : null),
      }}>
      {/* the party: Lumi and friends dance; the friends are smaller than Lumi on every screen */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, zIndex: 2, flexShrink: 0, width: sideways && shapeNews ? shapeW : undefined }}>
      <div aria-hidden="true" style={{ display: 'flex', alignItems: 'flex-end', gap: 'clamp(4px,2vw,20px)', marginBottom: sideways ? 0 : -12, zIndex: 2, flexShrink: 0 }}>
        {friends[0] && <PartyFriend art={friends[0]} delay={0.5} size={Math.round(lumiSize * 0.6)} />}
        <Critter art="lumi" size={lumiSize} mood={lumiMood} />
        {friends[1] && <PartyFriend art={friends[1]} delay={0.8} size={Math.round(lumiSize * 0.6)} flip />}
      </div>
      {/* a phone held sideways: the new shape beside the card, under Lumi */}
      {shapeNews && sideways && (
        <ShapeSurprise shapes={shapesToCome(profile)} fresh={newShape} ready={showButtons} wide={shapeW} onOpen={() => { stopNarration(); dispatch({ type: 'NAVIGATE', payload: 'shapes' }) }} />
      )}
      </div>

      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 18 }}
        className="px-panel"
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'clamp(8px,1.6dvh,14px)', zIndex: 1, width: '100%', maxWidth: sideways && shapeNews ? Math.min(500, vw - 40 - shapeW - musicRoom) : 500, padding: 'clamp(14px,2.4dvh,26px) clamp(14px,4vw,28px)' }}
      >
        {/* a new shape for Lumi: the big thing of this screen, first */}
        {shapeNews && !sideways && (
          <ShapeSurprise shapes={shapesToCome(profile)} fresh={newShape} ready={showButtons} onOpen={() => { stopNarration(); dispatch({ type: 'NAVIGATE', payload: 'shapes' }) }} />
        )}
        <div style={{ fontFamily: 'var(--font-heading)', fontSize: shapeNews ? 'clamp(22px, 5vw, 30px)' : 'clamp(26px, 6vw, 38px)', fontWeight: 700, color: 'var(--px-ink)', textAlign: 'center', lineHeight: 1.15 }}>
          {msg}
        </div>

        <div style={{ display: 'flex', gap: 10 }} aria-label={tr(`${stars} von 3 Sternen`, `${stars} of 3 stars`)}>
          {Array.from({ length: 3 }).map((_, idx) => (
            <motion.div key={idx}
              initial={{ scale: 0, rotate: -30, y: -40 }}
              animate={{ scale: idx < stars ? 1 : 0.7, rotate: 0, y: 0 }}
              transition={{ delay: 0.25 + idx * 0.18, type: 'spring', stiffness: 400, damping: 12 }}
              onAnimationStart={() => idx < stars && setTimeout(() => sfx.coin(), 500 + idx * 200)}
              style={{ filter: idx < stars ? 'drop-shadow(0 0 10px rgba(255,201,60,0.8))' : 'none' }}>
              <PxStar size="clamp(40px, 7dvh, 60px)" off={idx >= stars} />
            </motion.div>
          ))}
        </div>

        {showFraction && (
          <div style={{ fontFamily: 'var(--font-heading)', color: 'var(--px-ink)', fontSize: 'clamp(18px,2.4vw,24px)', fontWeight: 600, textAlign: 'center' }}>
            {tr(`${score} von ${total} gleich beim ersten Mal richtig`, `${score} of ${total} right on the first try`)}
          </div>
        )}
        {streakCount >= 2 && (
          <div className="px-chip" style={{ fontFamily: 'var(--font-heading)' }}>🔥 {tr(`${streakCount} Tage in Folge`, `${streakCount} days in a row`)}</div>
        )}

        <AnimatePresence>
          {sticker && <StickerSurprise emoji={sticker} />}
        </AnimatePresence>

        {newWear.length > 0 && !shapeNews && (
          <WearSurprise items={newWear} ready={showButtons} onOpen={() => { stopNarration(); dispatch({ type: 'NAVIGATE', payload: 'wardrobe', focus: newWear[newWear.length - 1].id }) }} />
        )}

        {/* Buttons — there from the start (the card stood empty for two
            seconds), but only tappable after a moment, so a tap meant for
            the game's last task doesn't land on one */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: showButtons ? 1 : 0.4, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          aria-hidden={!showButtons}
          style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', alignItems: 'center', pointerEvents: showButtons ? 'auto' : 'none' }}>
          {/* beside a new shape the way on is a smaller, second button. Shrunk to
              fit a low screen, every button keeps 44 px to tap (tapH). Sideways
              beside a new shape all of them share the rows, two to a row with
              less padding: one under the other they were too high for the screen */}
          {!(sideways && shapeNews) && mainBtn}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            {sideways && shapeNews && mainBtn}
            {secondary.map(b => (
              <button key={b.label} className={`px-btn ${shapeNews ? 'px-btn--parch' : 'px-btn--gold'} px-btn--md`} onClick={b.onClick} style={{ ...tapH, ...tight }}>
                {b.art ? <TileArt mod={b.art} size={28} bare /> : b.play ? <PxIcon name="play" size={20} /> : b.icon} {b.label}
              </button>
            ))}
            {main.onClick !== home && (
              <button className="px-btn px-btn--parch px-btn--md" onClick={home} aria-label={tr('Startseite', 'Home screen')} style={{ ...tapH, ...tight }}>🏠</button>
            )}
          </div>
        </motion.div>
      </motion.div>
      </div>
    </div>
  )
}

// A friend runs in from its side and stops next to Lumi. (They used to
// fly up from 200 px below: across the heading they stand on.)
function PartyFriend({ art, delay, flip, size }) {
  return (
    <motion.div initial={{ x: flip ? size : -size, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay, type: 'spring', stiffness: 200, damping: 14 }}>
      <Critter art={art} size={size} mood="dance" flip={flip} />
    </motion.div>
  )
}

// A present for Lumi: it pops open and the new thing jumps out. One tap on
// it (or on the wardrobe button) leads to the wardrobe to try it on.
function WearSurprise({ items, ready, onOpen }) {
  const item = items[items.length - 1]
  useEffect(() => { const t = setTimeout(() => sfx.sparkle(), 900); return () => clearTimeout(t) }, [])
  return (
    <motion.button type="button" onClick={onOpen} disabled={!ready} data-wear-surprise={items.map(t => t.id).join(' ')}
      aria-label={tr(`Ein Geschenk für Tolubi: ${items.map(t => t.name).join(', ')}. Zum Kleiderschrank`, `A present for Tolubi: ${items.map(t => t.name).join(', ')}. Go to the closet`)}
      initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 14 }}
      whileTap={{ scale: 0.95 }}
      style={{
        all: 'unset', boxSizing: 'border-box', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, padding: '6px 10px 6px 8px',
        borderRadius: 16, background: '#ffe6f0', border: '3px solid var(--px-ink)', boxShadow: '0 4px 0 rgba(42,27,61,0.3)', minHeight: 72,
      }}>
      <div style={{ position: 'relative', width: 64, height: 64, flexShrink: 0 }}>
        {/* the present, then what was in it */}
        <motion.div initial={{ scale: 1, opacity: 1 }} animate={{ scale: [1, 1.15, 0], opacity: [1, 1, 0], rotate: [0, -10, 10, 0] }} transition={{ delay: 0.7, duration: 0.6 }}
          style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Art art="🎁" size={56} />
        </motion.div>
        <motion.div initial={{ scale: 0, y: 10 }} animate={{ scale: [0, 1.25, 1], y: [10, -6, 0] }} transition={{ delay: 1.15, duration: 0.6 }}
          style={{ position: 'absolute', inset: 0, borderRadius: 14, background: 'radial-gradient(circle, #fffdf5 0%, #fff1d0 100%)', border: '3px solid #ffc93c' }}>
          <ThingPic item={item} size={58} />
        </motion.div>
      </div>
      <span className="px-btn px-btn--gold px-btn--md" aria-hidden="true" style={{ pointerEvents: 'none', gap: 6, padding: '0 12px' }}>
        <img src={asset('sprites/emoji/custom/kleiderschrank.webp')} alt="" style={{ width: 34, height: 34 }} /> {tr('Anziehen!', 'Try it on!')}
      </span>
    </motion.button>
  )
}

// Lumi may take a new shape: a present pops open and the shapes still to
// come peek out and wave. One tap on it leads to the place to choose.
function ShapeSurprise({ shapes, fresh, ready, wide, onOpen }) {
  useEffect(() => { const t = setTimeout(() => sfx.sparkle(), 900); return () => clearTimeout(t) }, [])
  const shown = shapes.slice(0, 5)
  // `wide`: the width of the column beside the card; the shapes overlap by
  // an eighth and fit inside it with the present's border and padding
  const fig = wide
    ? Math.min(70, Math.floor((wide - 36) / (shown.length - (shown.length - 1) * 0.12)))
    : Math.min(96, Math.round(330 / Math.max(3, shown.length)))
  return (
    <motion.button type="button" onClick={onOpen} disabled={!ready} data-shape-surprise={shown.map(f => f.id).join(' ')}
      aria-label={tr('Tolubi kann sich verwandeln. Aussuchen', 'Tolubi can change. Pick a character')}
      initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: fresh ? 0.4 : 0.2, type: 'spring', stiffness: 260, damping: 14 }}
      whileTap={{ scale: 0.96 }}
      style={{
        all: 'unset', boxSizing: 'border-box', cursor: 'pointer', position: 'relative', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '8px 10px 12px',
        borderRadius: 20, background: 'radial-gradient(ellipse at 50% 40%, #fff9dc 0%, #ffe48a 70%, #ffd25a 100%)', border: '4px solid var(--px-ink)', boxShadow: '0 0 0 4px #fff, 0 6px 0 rgba(42,27,61,0.35), 0 0 30px 8px rgba(255,214,90,0.8)',
      }}>
      {/* the present pops open and the shapes Lumi could take jump out and wave */}
      <div style={{ position: 'relative', height: fig + 6, width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
        <motion.div initial={{ scale: 1, opacity: 1 }} animate={{ scale: [1, 1.2, 0], opacity: [1, 1, 0], rotate: [0, -12, 12, 0] }} transition={{ delay: 0.8, duration: 0.7 }}
          style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Art art="🎁" size={Math.round(fig * 0.95)} />
        </motion.div>
        {shown.map((f, i) => (
          <motion.div key={f.id} initial={{ scale: 0, y: fig * 0.3 }} animate={{ scale: [0, 1.2, 1], y: [fig * 0.3, -fig * 0.12, 0] }} transition={{ delay: 1.3 + i * 0.12, duration: 0.55 }}
            style={{ marginLeft: i ? -fig * 0.12 : 0 }}>
            <motion.div animate={{ y: [0, -fig * 0.06, 0] }} transition={{ duration: 1.1, repeat: Infinity, delay: 2 + i * 0.2 }}>
              <ShapeFigure id={f.id} mood="wave" size={fig} />
            </motion.div>
          </motion.div>
        ))}
      </div>
      {/* the obvious thing to tap: a big green button with Lumi's present and a tick */}
      <motion.span className="px-btn px-btn--green px-btn--lg" aria-hidden="true" animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 1.2, repeat: Infinity, delay: 2 }}
        style={{ pointerEvents: 'none', gap: 8, width: '100%', justifyContent: 'center' }}>
        <Art art="🎁" size={34} />
        <svg viewBox="0 0 24 24" width="30" height="30"><path d="M8 4 L16 12 L8 20" stroke="#fff" strokeWidth="3.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </motion.span>
    </motion.button>
  )
}

// The chest opens and today's sticker jumps out
function StickerSurprise({ emoji }) {
  const s = STICKER_BY_EMOJI[emoji]
  useEffect(() => { const t = setTimeout(() => sfx.sparkle(), 700); return () => clearTimeout(t) }, [])
  return (
    <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.4, type: 'spring', stiffness: 260, damping: 14 }}
      aria-label={tr(`Neuer Sticker: ${s?.name ?? ''}`, `New sticker: ${s?.name ?? ''}`)}
      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 14px', borderRadius: 14, background: '#fff3c4', border: '3px solid var(--px-ink)' }}>
      <div style={{ position: 'relative', width: 64, height: 64 }}>
        <img src={journeyArt('chest-open.png')} alt="" style={{ width: 64, height: 64, imageRendering: 'pixelated' }} />
        <motion.div initial={{ y: 10, scale: 0.3 }} animate={{ y: -34, scale: 1, rotate: [0, -10, 10, 0] }} transition={{ delay: 0.7, duration: 0.8 }}
          style={{ position: 'absolute', left: 8, top: 0 }}>
          <Art art={emoji} size={48} />
        </motion.div>
      </div>
      <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, color: 'var(--px-ink)', fontSize: 18, lineHeight: 1.2 }}>
        {tr('Überraschung!', 'Surprise!')}<br />{tr('Ein neuer Sticker', 'A new sticker')}
      </div>
    </motion.div>
  )
}
