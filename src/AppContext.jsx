import React, { createContext, useContext, useReducer, useEffect, useRef } from 'react'
import * as narrator from './narrator.js'
import { MODULES, MODULE_BY_ID, playableModules, sortForAge } from './modules.js'
import { LANG, tr } from './lib/lang.js'
import { updateSkill, nextLevel, ratioOf, journeyFor, nextStopIndex, journeyHasLocked } from './lib/learning.js'
import { isLocked, hasFullVersion, hasCode, cleanFullVersion, needsRevalidate, revalidate, paywallOn, FREE_GAMES } from './lib/fullVersion.js'
import { settle as settlePlay } from './lib/playBilling.js'
import { isNativeApp } from './lib/platform.js'
import { inUsa, useStoreCountry } from './lib/storeRegion.js'
import { checkAge } from './lib/ageSignals.js'
import { stickerForDay } from './lib/stickers.js'
import { ITEM_BY_ID, isUnlocked, unlockedBetween, unlockedItems, wardrobeStars, cleanOutfit, wearToggle, knownIds } from './lib/wardrobe.js'
import { SHAPE_BY_ID, cleanShapes, cleanShape, drawnShape, freshShapes, shapesOwed, setCurrentShape } from './lib/shapes.js'
import { hashPin, withoutPin, pinFields } from './lib/pin.js'

export const AppContext = createContext(null)

export const MAX_LEVELS = {
  'number-intro': 10,
  'letter-intro': 10,
  numbers:        10,
  letters:        10,
  listen:         10,
  words:          10,
  patterns:       10,
  shapes:         10,
  emotions:       10,
  maze:           10,
  shadows:        10,
  bubbles:        10,
  sort:           10,
  clock:          10,
  words2:         10,
  weight:         10,
  // one level: a module without levels (see hasLevels)
  coloring:        1,
  'rocket-math': 10,
  'shapes-land': 10,
  'rhyme': 10,
  'initial-sound': 10,
  'empathy': 10,
  'shape-build': 10,
  trace:         10,
}

/**
 * A module with a single level has no levels to speak of (the Mal-Atelier,
 * a free painting tool): no level chip, no level picker, no stars, no
 * results screen. Finishing it counts as a game played, and the app goes
 * back home; the module celebrates the end itself.
 */
export const hasLevels = id => (MAX_LEVELS[id] ?? 2) > 1

function freshProgress() {
  return { currentLevel: 1, levelStars: {}, completed: false }
}

const ALL_MODULE_IDS = Object.keys(MAX_LEVELS)

// Münzen gab es hier einmal. Sie waren ein reiner Zähler ohne Laden: man
// sammelte sie, sah sie an drei Stellen, und mehr passierte nicht. Ein Etikett,
// das eine Währung verspricht und keine ist, wirft bei jedem, der es sieht,
// dieselbe Frage auf — wofür? Fortschritt zeigen jetzt allein die Sterne.

// ── Datum ────────────────────────────────────────────────────────────────────
// Lokales Datum. toISOString() rechnet in UTC — in Deutschland begann der
// neue Tag (Serie, Tagesaufgaben) erst um 1 oder 2 Uhr nachts.
const pad = n => String(n).padStart(2, '0')
const dayStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export function todayStr() { return dayStr(new Date()) }
function yesterdayStr() { const d = new Date(); d.setDate(d.getDate() - 1); return dayStr(d) }

/** The streak as it stands today: a streak not continued yesterday is over. */
export function liveStreak(streak) {
  const s = streak ?? { count: 0, lastDate: null }
  return s.lastDate === todayStr() || s.lastDate === yesterdayStr() ? (s.count ?? 0) : 0
}

// ── Tagesaufgaben ────────────────────────────────────────────────────────────
// Zählen pro Kind und pro Tag, gespeichert im Profil. Vorher lagen die Zähler
// sitzungsweit im State: Geschwister erbten sie beim Profilwechsel, und nach
// dem Neuladen war alles weg.
//
// `goal` und `count` beschreiben den Fortschritt, damit die Startseite ihn
// zeigen kann (🎮🎮⬜ statt nur eines Textes). `kind`: an einem Tag nie zwei
// Aufgaben derselben Art ("3 Level" und "5 Level" zugleich).
const worldCount = world => d => (d.playedIds ?? []).filter(id => MODULE_BY_ID[id]?.world === world).length ? 1 : 0
export const ALL_MISSIONS = [
  { id: 'play3',            icon: '🎮', kind: 'plays',   goal: 3, count: d => d.plays ?? 0 },
  { id: 'play2diff',        icon: '🎲', kind: 'variety', goal: 2, count: d => (d.playedIds ?? []).length },
  { id: 'level3',           icon: '🎯', kind: 'levels',  goal: 3, count: d => d.levels ?? 0 },
  { id: 'stars3',           icon: '⭐', kind: 'stars',   goal: 1, count: d => (d.got3Stars ? 1 : 0) },
  { id: 'newgame',          icon: '✨', kind: 'new',     goal: 1, count: d => (d.newIds ?? []).length ? 1 : 0 },
  { id: 'world-zahlen',     icon: '🔢', kind: 'world',   goal: 1, count: worldCount('zahlen'),     world: 'zahlen' },
  { id: 'world-buchstaben', icon: '🔤', kind: 'world',   goal: 1, count: worldCount('buchstaben'), world: 'buchstaben' },
  // no longer handed out (it doubled "3 Level"), kept for days already saved
  { id: 'level5',           icon: '🏅', kind: 'levels',  goal: 5, count: d => d.levels ?? 0, retired: true },
]
export const missionDef = id => ALL_MISSIONS.find(m => m.id === id)

// A mission the child can't do with the games it can play is not handed
// out: parents can switch games off (a world without games, no new game
// left), and the free version has five games.
const hasPlayed = (profile, id) => (profile?.progress?.[id]?.plays ?? 0) > 0
  || Object.keys(profile?.progress?.[id]?.levelStars ?? {}).length > 0

/**
 * A game the child opens for the first time explains itself: the help box
 * comes up by itself and has to be ticked off before the game starts
 * (GameScreen). Ticked off once per child and game; a child who has played
 * the game before knows it.
 */
export const needsHelpFirst = (profile, id) => !!profile && !profile.helpSeen?.[id] && !hasPlayed(profile, id)
function missionPossible(m, profile, fv) {
  if (!m) return false
  const mods = playableModules(profile, fv)
  if (m.kind === 'world')   return mods.some(x => x.world === m.world)
  if (m.kind === 'variety') return mods.length >= 2
  if (m.kind === 'new')     return mods.some(x => !hasPlayed(profile, x.id))
  return true
}

// Every child gets its own three, different from day to day. `keep`: the
// missions of today that stay when the games change (parent area).
function pickMissions(dateStr, profile, keep = [], fv = null) {
  let hash = 0
  for (const c of dateStr + (profile?.id ?? '')) hash = (hash * 31 + c.charCodeAt(0)) >>> 0
  const pool = ALL_MISSIONS.filter(m => !m.retired && !keep.some(k => k.id === m.id) && missionPossible(m, profile, fv))
  const picked = [...keep]
  while (picked.length < 3 && pool.length) {
    const [m] = pool.splice(hash % pool.length, 1)
    hash = (hash * 1103515245 + 12345) >>> 0
    if (picked.some(p => missionDef(p.id)?.kind === m.kind)) continue
    picked.push({ id: m.id, icon: m.icon })
  }
  return picked
}

function freshDay(date, profile, fv) {
  return { date, missions: pickMissions(date, profile, [], fv), completedIds: [], plays: 0, levels: 0, playedIds: [], newIds: [], got3Stars: false }
}
function ensureDay(dm, profile, fv) {
  const today = todayStr()
  if (dm?.date === today) return { plays: 0, levels: 0, playedIds: [], newIds: [], got3Stars: false, ...dm }
  return freshDay(today, profile, fv)
}

// ── Sterne-Bonus ─────────────────────────────────────────────────────────────
// Früher wuchs damit ein Bauernhof auf der Startseite (mit den Sternen und
// Extra-Sternen für Tagesaufgaben). Der Hof ist weg, die Zählung bleibt im
// Spielstand, damit alte Spielstände gültig bleiben.
export const MISSION_BONUS = 2
export function totalStars(progress) {
  return Object.values(progress ?? {})
    .reduce((sum, p) => sum + Object.values(p?.levelStars ?? {}).reduce((a, b) => a + (b ?? 0), 0), 0)
}
export const farmPoints = profile => totalStars(profile?.progress) + (profile?.farmBonus ?? 0)

// ── Lumis Kleiderschrank (lib/wardrobe.js) ───────────────────────────────────
// The stars unlock things for Lumi to wear. Nothing is spent: what counts
// are the stars ever EARNED (`starsEver`): every star a result adds is
// added, also in a game the parents started over (RESET_MODULE) and played
// again, so the wardrobe moves on at once; it never goes down and is never
// below the current total.
export const profileWardrobeStars = profile => wardrobeStars(profile, totalStars(profile?.progress))
// (knownIds: the saved lists cleaned; a top or a bottom of an old save counts as its outfit)
// what is worn and also unlocked (a save from elsewhere may say otherwise)
const wearable = p => {
  const o = cleanOutfit(p.outfit), stars = profileWardrobeStars(p)
  for (const k of Object.keys(o)) if (o[k] && !isUnlocked(ITEM_BY_ID[o[k]], stars)) o[k] = null
  return o
}
const freshWardrobe = () => ({ outfit: cleanOutfit(null), wardrobeSeen: [], wardrobeTried: [], starsEver: 0 })

// ── Lumis Ideen für heute ────────────────────────────────────────────────────
// Der Tagesplan (lib/learning.js): vier Spiele und eine Bewegungspause,
// danach ein Sticker als Überraschung. Pro Kind und Tag einer.
export const JOURNEY_BONUS = 3
// Only games the child can play (the free version: the five free ones)
export function journeyContext(profile, fv = null) {
  return { mods: sortForAge(playableModules(profile, fv), profile), maxLevels: MAX_LEVELS, today: todayStr(), locked: id => isLocked(id, fv) }
}
function withJourney(profile, fv) {
  const j = journeyFor(profile, journeyContext(profile, fv))
  return j === profile.journey ? profile : { ...profile, journey: j }
}
// The full version came or went: today's ideas of every child planned
// again where they have to be (a locked game in them) or may be (not
// started yet: the new games can be in them at once)
function replanAll(profiles, fv) {
  const out = {}
  for (const [id, p] of Object.entries(profiles ?? {})) {
    const j = p.journey
    const fresh = j?.date === todayStr() && !(j.done ?? []).length
    out[id] = fresh || journeyHasLocked(j, mid => isLocked(mid, fv)) ? withJourney({ ...p, journey: fresh ? null : j }, fv) : p
  }
  return out
}
// A stop is done: mark it, and say what comes next
function markStop(journey, idx) {
  if (!journey || typeof idx !== 'number' || journey.date !== todayStr() || !journey.stops?.[idx]) return journey
  const done = Array.from(new Set([...(journey.done ?? []), idx]))
  return { ...journey, done }
}

/** Minutes played today. */
export const todayMs = profile => profile?.playLog?.[todayStr()]?.ms ?? 0

function freshProfile(overrides = {}) {
  return {
    id: 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: tr('Kind', 'Child'),
    age: 5,
    avatar: '😊',
    createdAt: new Date().toISOString(),
    progress: Object.fromEntries(ALL_MODULE_IDS.map(id => [id, freshProgress()])),
    farmLevel: 1,
    farmBonus: 0,
    streak: { count: 0, lastDate: null },
    dailyMission: { date: null, missions: [], completedIds: [] },
    playLog: {},
    lastPlayed: null,
    // games the parents switched off for this child (parent area)
    hiddenGames: [],
    // today's journey (lib/learning.js) and the stickers from its treasure chests
    journey: null,
    stickers: [],
    // Lumis Kleiderschrank: what Lumi wears, the things seen in the
    // wardrobe and tried on once, the highest total of stars
    ...freshWardrobe(),
    // Lumi verwandelt sich (lib/shapes.js): the shapes owned (in order), the
    // one Lumi is now (null: not chosen, drawn as the chick), whether the
    // free first choice was made and whether the next waits for a game
    ...freshShapes(),
    ...overrides,
  }
}

// No PIN until the parents choose one (the gate asks a question until
// then); a chosen PIN is kept only as a salted hash (settings.pinHash,
// lib/pin.js). Old saves had parentPin '1234' here, and a chosen PIN as it
// was typed: see cleanSettings and MIGRATE_PIN.
const DEFAULT_SETTINGS = { pinIsDefault: true, voiceVolume: 1, dailyLimitMin: 0 }

// Settings as loaded: the default PIN of old saves ('1234', never asked
// for) goes; an own PIN typed in plain stays until MIGRATE_PIN hashes it.
function cleanSettings(settings) {
  const out = { ...DEFAULT_SETTINGS, ...(settings || {}) }
  if (out.pinIsDefault !== false || typeof out.parentPin !== 'string' || out.pinHash) delete out.parentPin
  if (out.pinIsDefault !== false) delete out.pinHash
  return out
}

export const initialState = {
  screen:          'welcome',
  language:        LANG,
  activeProfileId: null,
  profiles:        {},
  currentGame:     null,
  gameResult:      null,
  settings:        DEFAULT_SETTINGS,
  // the full version on this device (lib/fullVersion.js), not a child's
  fullVersion:     null,
  // not saved: a locked game the child tapped (the home screen shows
  // "Dieses Spiel schläft noch")
  lockedGame:      null,
  // not saved: whether the last save to the browser failed (storage full)
  _saveFailed:     false,
}

// Helper to update the active profile (or the one the parent area names)
function updateActiveProfile(state, updater, profileId) {
  const id = profileId ?? state.activeProfileId
  if (!id || !state.profiles[id]) return state
  return {
    ...state,
    profiles: {
      ...state.profiles,
      [id]: updater(state.profiles[id]),
    },
  }
}

// Keeps the play log to the last five weeks
function pruneLog(log) {
  const keys = Object.keys(log).sort()
  return keys.length <= 35 ? log : Object.fromEntries(keys.slice(-35).map(k => [k, log[k]]))
}

// The stars a game reported are the ones its first-try answers give (most
// games) — not a game that rates by something else (Memo by moves).
const providedStarsMatch = (stars, score, total) => {
  const share = score / total
  return (share >= 0.85 ? 3 : share >= 0.6 ? 2 : 1) === stars
}

export function reducer(state, action) {
  switch (action.type) {

    case 'RESET_ALL':
      return { ...initialState, language: state.language, settings: state.settings, fullVersion: state.fullVersion }

    case 'RESET_MODULE': {
      const id = action.payload?.id ?? action.payload
      return updateActiveProfile(state, p => ({
        ...p,
        // the stars of this game stay counted for the wardrobe
        starsEver: profileWardrobeStars(p),
        progress: { ...p.progress, [id]: freshProgress() },
        // a game started over explains itself again
        helpSeen: { ...(p.helpSeen ?? {}), [id]: false },
      }), action.payload?.profileId)
    }

    // The help box of a game was ticked off (the first time it is played)
    case 'HELP_SEEN': {
      const id = action.payload
      if (!id) return state
      return updateActiveProfile(state, p => (p.helpSeen?.[id] ? p : { ...p, helpSeen: { ...(p.helpSeen ?? {}), [id]: true } }))
    }

    // Setting the level from the parent area only moves the starting point.
    // It used to set completed:false as well, so a mastered game lost its
    // trophy and the farm its animal, and the next round celebrated the
    // "first" mastery again.
    case 'SET_MODULE_LEVEL': {
      const { id, level, profileId } = action.payload
      return updateActiveProfile(state, p => {
        const prev = p.progress[id] ?? freshProgress()
        return {
          ...p,
          progress: { ...p.progress, [id]: { ...prev, currentLevel: level } },
        }
      }, profileId)
    }

    case 'ADD_PROFILE': {
      const id = 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
      const newProfile = freshProfile({
        id,
        name: action.payload.name,
        // may stay open in the onboarding; recommendations then assume 5
        age: action.payload.age ?? null,
        avatar: action.payload.emoji || action.payload.avatar || '😊',
      })
      // the Lumi the child chose on the ring when it was created (the free first choice)
      if (SHAPE_BY_ID[action.payload.shape]) Object.assign(newProfile, { shapes: [action.payload.shape], shape: action.payload.shape, shapePicked: true, shapeWait: true })
      newProfile.dailyMission = freshDay(todayStr(), newProfile, state.fullVersion)
      return {
        ...state,
        profiles: { ...state.profiles, [id]: newProfile },
        activeProfileId: id,
      }
    }

    case 'UPDATE_PROFILE': {
      const { id, name, age, avatar } = action.payload
      if (!state.profiles[id]) return state
      return {
        ...state,
        profiles: {
          ...state.profiles,
          [id]: {
            ...state.profiles[id],
            ...(name   !== undefined ? { name }   : {}),
            ...(age    !== undefined ? { age }    : {}),
            ...(avatar !== undefined ? { avatar } : {}),
          },
        },
      }
    }

    case 'SET_ACTIVE_PROFILE':
      return { ...state, activeProfileId: action.payload }

    case 'DELETE_PROFILE': {
      const { [action.payload]: _, ...rest } = state.profiles
      const remaining = Object.keys(rest)
      const newActive = state.activeProfileId === action.payload
        ? (remaining[0] ?? null)
        : state.activeProfileId
      return {
        ...state, profiles: rest, activeProfileId: newActive,
        ...(newActive ? {} : { screen: 'profile' }),
      }
    }

    case 'RESET_PROFILE': {
      const id = action.payload || state.activeProfileId
      if (!id || !state.profiles[id]) return state
      const reset = {
        ...state.profiles[id],
        progress: Object.fromEntries(ALL_MODULE_IDS.map(mid => [mid, freshProgress()])),
        farmLevel: 1,
        farmBonus: 0,
        streak: { count: 0, lastDate: null },
        // the "Weiterspielen" card pointed at a game whose progress is gone
        lastPlayed: null,
        journey: null,
        stickers: [],
        helpSeen: {},
        ...freshWardrobe(),
        ...freshShapes(),
      }
      reset.dailyMission = freshDay(todayStr(), reset, state.fullVersion)
      // today's ideas planned again at once: the parent area lies over the
      // home screen, which stays mounted, so nothing else would plan them
      // and home showed "Alle Ideen geschafft!" until a reload
      return { ...state, profiles: { ...state.profiles, [id]: withJourney(reset, state.fullVersion) } }
    }

    // Parent area: switch a game off (or on again) for one child. The last
    // game that is still on stays on. Open missions of today that can't be
    // done with the games left are swapped for others.
    case 'SET_GAME_HIDDEN': {
      const { id, hidden, profileId } = action.payload
      if (!MODULE_BY_ID[id]) return state
      return updateActiveProfile(state, p => {
        const was = p.hiddenGames ?? []
        const next = hidden ? Array.from(new Set([...was, id])) : was.filter(x => x !== id)
        if (MODULES.every(m => next.includes(m.id))) return p
        // the free version: one free game always stays, so there is something to play
        if (!hasFullVersion(state.fullVersion) && FREE_GAMES.every(g => next.includes(g))) return p
        let q = { ...p, hiddenGames: next }
        // today's journey not started yet and one of its games is now off:
        // plan it again with the games left
        const j = q.journey
        if (j?.date === todayStr() && !(j.done ?? []).length && j.stops?.some(st => next.includes(st.moduleId))) {
          q = withJourney({ ...q, journey: null }, state.fullVersion)
        }
        const dm = q.dailyMission
        if (dm?.date !== todayStr()) return q
        const missions = dm.missions ?? []
        const keep = missions.filter(m => (dm.completedIds ?? []).includes(m.id) || missionPossible(missionDef(m.id), q, state.fullVersion))
        return keep.length === missions.length ? q : { ...q, dailyMission: { ...dm, missions: pickMissions(dm.date, q, keep, state.fullVersion) } }
      }, profileId)
    }

    case 'NAVIGATE':
      return { ...state, screen: action.payload, ...(action.create ? { profileCreate: true } : { profileCreate: false }), wardrobeFocus: action.focus ?? null }

    // Every way into a game comes through here (a tile, Lumi's idea, the
    // results, the movement break): a game of the full version without it
    // opens no game but the home screen's "Dieses Spiel schläft noch".
    case 'START_GAME':
      if (isLocked(action.payload?.moduleId, state.fullVersion)) {
        return { ...state, screen: 'home', currentGame: null, lockedGame: action.payload.moduleId }
      }
      return { ...state, screen: 'game', currentGame: action.payload, lockedGame: null }

    case 'LOCKED_CLOSE':
      return state.lockedGame ? { ...state, lockedGame: null } : state

    // The full version: a code was taken (parent area). Only an entitlement
    // that unlocks counts here.
    case 'FULL_VERSION_SET': {
      const fv = cleanFullVersion(action.payload)
      if (!hasCode(fv)) return state
      return { ...state, fullVersion: fv, lockedGame: null, profiles: replanAll(state.profiles, fv) }
    }

    // "Code auf diesem Gerät entfernen" (parent area)
    case 'FULL_VERSION_REMOVE':
      return { ...state, fullVersion: null, profiles: replanAll(state.profiles, null) }

    // The monthly check came back (AppProvider). For the code it was asked
    // for only: removed or changed in the meantime, the answer is old.
    case 'FULL_VERSION_CHECKED': {
      const { key, outcome, fullVersion } = action.payload ?? {}
      if (!hasCode(state.fullVersion) || state.fullVersion.key !== key) return state
      if (outcome === 'revoked') {
        const fv = cleanFullVersion(fullVersion) ?? { revokedAt: new Date().toISOString() }
        return { ...state, fullVersion: fv, profiles: replanAll(state.profiles, fv) }
      }
      const fv = cleanFullVersion(fullVersion)
      return hasCode(fv) ? { ...state, fullVersion: fv } : state
    }

    // Lumis Kleiderschrank: a tap on a thing puts it on, a second tap takes
    // it off; one thing per place (head, face, neck, back, hold, outfit,
    // shoes). Locked things stay off.
    case 'WARDROBE_WEAR': {
      const item = ITEM_BY_ID[action.payload]
      const p0 = state.profiles[state.activeProfileId]
      if (!item || !p0 || !isUnlocked(item, profileWardrobeStars(p0))) return state
      return updateActiveProfile(state, p => {
        const outfit = cleanOutfit(p.outfit)
        const on = outfit[item.slot] !== item.id
        return {
          ...p,
          outfit: wearToggle(outfit, item),
          wardrobeTried: on ? knownIds([...(p.wardrobeTried ?? []), item.id]) : knownIds(p.wardrobeTried),
          wardrobeSeen: knownIds([...(p.wardrobeSeen ?? []), item.id]),
        }
      })
    }

    // Everything off at once (the plain Lumi beside Lumi in the wardrobe)
    case 'WARDROBE_UNDRESS': {
      const p = state.profiles[state.activeProfileId]
      if (!p || !Object.values(cleanOutfit(p.outfit)).some(Boolean)) return state
      return updateActiveProfile(state, q => ({ ...q, outfit: cleanOutfit(null) }))
    }

    // The wardrobe was opened: what is unlocked has been seen (the sign on
    // the home screen's button goes)
    case 'WARDROBE_SEEN': {
      const p = state.profiles[state.activeProfileId]
      if (!p) return state
      const ids = unlockedItems(profileWardrobeStars(p)).map(t => t.id)
      const seen = knownIds(p.wardrobeSeen)
      if (ids.every(id => seen.includes(id))) return state
      return updateActiveProfile(state, q => ({ ...q, wardrobeSeen: knownIds([...seen, ...ids]) }))
    }

    // Lumi verwandelt sich (lib/shapes.js). The free first choice: any of
    // the five, once (a new child in the set-up, a child from before the
    // shapes on the home screen). The stars won before wait for a game.
    case 'SHAPE_FIRST': {
      const id = action.payload
      const p = state.profiles[state.activeProfileId]
      if (!p || !SHAPE_BY_ID[id] || p.shapePicked) return state
      return updateActiveProfile(state, q => ({ ...q, shapes: cleanShapes([...cleanShapes(q.shapes), id]), shape: id, shapePicked: true, shapeWait: true }))
    }

    // The free first choice was closed without choosing (it stops opening
    // by itself after the second time, lib/shapes.js offerFirstByItself)
    case 'SHAPE_OFFER_CLOSED': {
      const p = state.profiles[state.activeProfileId]
      if (!p || p.shapePicked) return state
      return updateActiveProfile(state, q => ({ ...q, shapeOffersClosed: (q.shapeOffersClosed ?? 0) + 1 }))
    }

    // A shape won with stars: only while one is owed and only one not owned
    // yet; Lumi takes it at once, and the next one waits for the next game.
    case 'SHAPE_CHOOSE': {
      const id = action.payload
      const p = state.profiles[state.activeProfileId]
      if (!p || !SHAPE_BY_ID[id] || cleanShapes(p.shapes).includes(id)) return state
      if (!shapesOwed(p, profileWardrobeStars(p))) return state
      return updateActiveProfile(state, q => ({ ...q, shapes: [...cleanShapes(q.shapes), id], shape: id, shapeWait: true }))
    }

    // Who Lumi is now: one of the shapes owned. Exactly one is always
    // chosen; the same again changes nothing.
    case 'SHAPE_SET': {
      const p = state.profiles[state.activeProfileId]
      const id = action.payload
      if (!p || !p.shapePicked || !cleanShapes(p.shapes).includes(id) || p.shape === id) return state
      return updateActiveProfile(state, q => ({ ...q, shape: id }))
    }

    // The movement break of today's journey (screens/MoveBreakScreen.jsx)
    case 'START_MOVE':
      return { ...state, screen: 'move', moveStop: action.payload }

    case 'ENSURE_DAILY_MISSION': {
      const p0 = state.profiles[state.activeProfileId]
      if (!p0) return state
      const dm = p0.dailyMission
      const missionsOk = dm?.date === todayStr() && (dm.missions ?? []).length
      const journeyOk = p0.journey?.date === todayStr() && !journeyHasLocked(p0.journey, id => isLocked(id, state.fullVersion))
      if (missionsOk && journeyOk) return state
      return updateActiveProfile(state, p => withJourney(missionsOk ? p : { ...p, dailyMission: ensureDay(dm, p, state.fullVersion) }, state.fullVersion))
    }

    // The movement break of the journey is done
    case 'JOURNEY_STOP_DONE':
      return updateActiveProfile(state, p => ({ ...p, journey: markStop(p.journey, action.payload) }))

    // All stops done: the treasure chest gives today's sticker and a bonus
    // for the farm. Once a day.
    case 'OPEN_CHEST': {
      return updateActiveProfile(state, p => {
        const j = p.journey
        if (!j || j.date !== todayStr() || j.chest || nextStopIndex(j) !== -1) return p
        const sticker = stickerForDay(p.stickers ?? [], j.date + p.id)
        return {
          ...p,
          journey: { ...j, chest: sticker ?? 'none' },
          stickers: sticker ? [...(p.stickers ?? []), sticker] : (p.stickers ?? []),
          farmBonus: (p.farmBonus ?? 0) + JOURNEY_BONUS,
        }
      })
    }

    // Time spent in a game, for the parent area and the daily time limit.
    case 'ADD_PLAYTIME': {
      const ms = Math.max(0, Math.min(action.payload?.ms ?? 0, 60 * 60 * 1000))
      if (!ms) return state
      return updateActiveProfile(state, p => {
        const today = todayStr()
        const log = { ...(p.playLog ?? {}) }
        const day = log[today] ?? { ms: 0, games: 0 }
        log[today] = { ...day, ms: day.ms + ms }
        return { ...p, playLog: pruneLog(log) }
      })
    }

    case 'FINISH_GAME': {
      const { moduleId, level, score, total } = action.payload
      // a module without levels earns no stars: nothing is right or wrong there
      const leveled = hasLevels(moduleId)
      const stars = leveled ? action.payload.stars : 0
      const maxLevel = MAX_LEVELS[moduleId] ?? 5
      const profile = state.profiles[state.activeProfileId]
      if (!profile) return state
      const today = todayStr()

      const prev = profile.progress[moduleId] ?? freshProgress()
      const prevLevelStars = prev.levelStars ?? {}
      const prevBestStars  = prevLevelStars[level] ?? 0
      const neverPlayed    = !(prev.plays > 0) && Object.keys(prevLevelStars).length === 0

      const newLevelStars = stars > 0 || level in prevLevelStars
        ? { ...prevLevelStars, [level]: Math.max(prevBestStars, stars) }
        : prevLevelStars

      // The next suggested level and the review schedule (lib/learning.js):
      // up after a round with mostly first-try answers, the same level to
      // practise after a hard one, one down after two very hard ones.
      // Games that rate themselves (Memo) count by their stars.
      const ratio = total > 0 && providedStarsMatch(stars, score, total) ? ratioOf(score, total)
        : stars >= 3 ? 1 : stars === 2 ? 0.7 : 0.45
      const sameLevelRatios = prev.levelRatios?.[level] ?? []
      const newCurrentLevel = nextLevel({ level, currentLevel: prev.currentLevel, maxLevel, ratio, sameLevelRatios })
      // painting is no skill to review (lib/learning.js)
      const skill = leveled ? updateSkill(prev.skill, { ratio, today }) : prev.skill

      const levels = Array.from({ length: maxLevel }, (_, i) => i + 1)
      const completed = leveled && levels.every(l => (newLevelStars[l] ?? 0) >= 1)
      // Celebrated once: masteredAt stays when the parent area moves the level
      const justCompleted = completed && !prev.masteredAt
      // "Meister" only with mostly two or three stars; otherwise all levels
      // are done and there are stars left to win
      const masteredWell  = completed && levels.reduce((a, l) => a + (newLevelStars[l] ?? 0), 0) >= 2 * maxLevel
      const isNewBest     = stars > prevBestStars
      const isFirstPass   = prevBestStars === 0 && stars >= 1
      const nextLevelNum  = level < maxLevel ? level + 1 : null

      // The streak counts days on which the child played, not days the app
      // was opened (it used to grow by just picking a profile).
      const st = profile.streak ?? { count: 0, lastDate: null }
      const streak = st.lastDate === today ? st
        : { count: st.lastDate === yesterdayStr() ? (st.count ?? 0) + 1 : 1, lastDate: today }

      // ── Tagesaufgaben ──
      const day = ensureDay(profile.dailyMission, profile, state.fullVersion)
      const counted = {
        ...day,
        plays:     (day.plays ?? 0) + 1,
        levels:    (day.levels ?? 0) + (stars >= 1 ? 1 : 0),
        got3Stars: day.got3Stars || stars === 3,
        playedIds: Array.from(new Set([...(day.playedIds ?? []), moduleId])),
        newIds:    neverPlayed ? Array.from(new Set([...(day.newIds ?? []), moduleId])) : (day.newIds ?? []),
      }
      const newlyCompletedMissionIds = (counted.missions ?? [])
        .map(m => m.id)
        .filter(id => !(counted.completedIds ?? []).includes(id))
        .filter(id => { const d = missionDef(id); return d && d.count(counted) >= d.goal })
      counted.completedIds = [...(counted.completedIds ?? []), ...newlyCompletedMissionIds]

      const log = { ...(profile.playLog ?? {}) }
      log[today] = { ms: 0, ...log[today], games: (log[today]?.games ?? 0) + 1 }

      // Today's plan: this game was one of Lumi's ideas — started from the
      // idea, or picked freely on the home screen (the same game counts)
      const j0 = profile.journey
      const stopIdx = state.currentGame?.journeyStop ?? (j0?.date === today
        ? (j0.stops ?? []).findIndex((st, i) => st.moduleId === moduleId && !(j0.done ?? []).includes(i))
        : -1)
      const journey = markStop(profile.journey, stopIdx)
      const onJourney = journey !== profile.journey || (typeof stopIdx === 'number' && stopIdx >= 0 && profile.journey?.date === today)

      const updatedProfile = {
        ...profile,
        journey,
        streak,
        farmBonus: (profile.farmBonus ?? 0) + MISSION_BONUS * newlyCompletedMissionIds.length,
        dailyMission: counted,
        playLog: pruneLog(log),
        lastPlayed: { moduleId, ts: new Date().toISOString() },
        progress: {
          ...profile.progress,
          [moduleId]: {
            ...prev,
            currentLevel: newCurrentLevel,
            levelStars:   newLevelStars,
            completed,
            ...(completed && !prev.masteredAt ? { masteredAt: new Date().toISOString() } : {}),
            plays:    (prev.plays ?? 0) + 1,
            lastStars: leveled ? stars : undefined,
            lastTs:   new Date().toISOString(),
            skill,
            levelRatios: { ...(prev.levelRatios ?? {}), [level]: [...sameLevelRatios, Math.round(ratio * 100) / 100].slice(-3) },
          },
        },
      }

      // the new total may unlock things in Lumi's wardrobe
      const wardrobeBefore = profileWardrobeStars(profile)
      const sumStars = ls => Object.values(ls ?? {}).reduce((a, b) => a + (b ?? 0), 0)
      const earned = Math.max(0, sumStars(newLevelStars) - sumStars(prevLevelStars))
      updatedProfile.starsEver = Math.max(wardrobeBefore + earned, totalStars(updatedProfile.progress))
      const newWear = unlockedBetween(wardrobeBefore, updatedProfile.starsEver).map(t => t.id)
      // a new shape for Lumi may be won: a new step reached, or the next
      // one that waited for this game (lib/shapes.js shapesOwed)
      const shapeBefore = shapesOwed(profile, wardrobeBefore)
      updatedProfile.shapeWait = false
      const newShape = !shapeBefore && shapesOwed(updatedProfile, updatedProfile.starsEver) > 0

      return {
        ...state,
        screen: leveled ? 'results' : 'home',
        profiles: { ...state.profiles, [state.activeProfileId]: updatedProfile },
        gameResult: {
          moduleId, level, stars, score, total,
          prevBestStars,
          isNewBest,
          isFirstPass,
          justCompleted,
          masteredWell,
          nextLevelNum,
          maxLevel,
          // what Lumi suggests next: higher, the same level to practise, or easier
          suggestedLevel: newCurrentLevel,
          ratio,
          // followed: the child started this game from Lumi's idea (or from
          // the idea button after a game), not from its tile
          journey: onJourney ? { next: nextStopIndex(journey), total: journey.stops.length, followed: typeof state.currentGame?.journeyStop === 'number' } : null,
          newMissionsCompleted: newlyCompletedMissionIds,
          streakCount: streak.count,
          streakGrew: st.lastDate !== today,
          newWear,
          newShape,
          farmBefore: farmPoints(profile),
          farmAfter:  farmPoints(updatedProfile),
        },
      }
    }

    // the payload is the PIN's hash (lib/pin.js hashPin), never the PIN
    case 'SET_PARENT_PIN': {
      if (typeof action.payload !== 'string' || !action.payload.includes(':')) return state
      const { parentPin: _old, ...settings } = state.settings
      return { ...state, settings: { ...settings, pinHash: action.payload, pinIsDefault: false } }
    }

    // An own PIN of an old save, typed in plain, replaced by its hash
    // (AppProvider, once at the start). Only if it is still that PIN.
    case 'MIGRATE_PIN': {
      const { plain, hash } = action.payload ?? {}
      if (!hash || state.settings?.parentPin !== plain) return state
      const { parentPin: _old, ...settings } = state.settings
      return { ...state, settings: { ...settings, pinHash: hash, pinIsDefault: false } }
    }

    case 'SET_SETTING':
      return { ...state, settings: { ...state.settings, ...action.payload } }

    case 'SAVE_STATUS':
      return state._saveFailed === !action.payload ? state : { ...state, _saveFailed: !action.payload }

    // Spielstand aus einer Sicherung (Elternbereich). Läuft durch dieselbe
    // Migration wie das Laden beim Start.
    // The PIN stays this device's: a backup has none (backupData), and the
    // one of an older backup file is not taken over. So does the full
    // version: a backup carries no code, and a file with one in it (made by
    // hand) unlocks nothing; on a new device the parents enter the code.
    case 'IMPORT_SAVE': {
      const migrated = migrateToV2(action.payload)
      const ids = Object.keys(migrated.profiles)
      if (!ids.length) return state
      const settings = { ...withoutPin(migrated.settings), ...pinFields(state.settings) }
      return { ...state, ...migrated, settings, fullVersion: state.fullVersion, lockedGame: null, screen: ids.length > 1 ? 'profile' : 'home' }
    }

    case 'LOAD_SAVE':
      return { ...state, ...action.payload }

    default:
      return state
  }
}

// ── V2 Migration ──────────────────────────────────────────────────────────────
function migrateProgress(rawProgress) {
  const migrated = {}
  for (const [id, val] of Object.entries(rawProgress || {})) {
    if (!val) { migrated[id] = freshProgress(); continue }
    if (typeof val.levelStars === 'object' && !Array.isArray(val.levelStars)) {
      // Mastered before masteredAt existed: already celebrated, don't again
      migrated[id] = val.completed && !val.masteredAt ? { ...val, masteredAt: 'before-2026-10' } : val
      continue
    }
    const oldStars  = val.stars ?? 0
    const oldLevel  = val.level ?? 1
    const completed = val.completedLevels ?? []
    const levelStars = {}
    completed.forEach(l => { levelStars[l] = Math.max(1, oldStars) })
    if (oldStars > 0 && completed.length === 0) levelStars[1] = oldStars
    migrated[id] = { currentLevel: oldLevel, levelStars, completed: false }
  }
  for (const id of ALL_MODULE_IDS) {
    if (!migrated[id]) migrated[id] = freshProgress()
  }
  return migrated
}

// Felder, die es nicht mehr gibt: die Münzen und der Merker, der den
// Münz-Bonus für Tagesserien einmalig machte. Sie werden beim Laden verworfen;
// weil der Speicher-Effekt den geladenen Zustand zurückschreibt, verschwinden
// sie damit beim nächsten Speichern auch aus dem Browser.
//
// Bewusst nur ein Entfernen von Schlüsseln — Fortschritt, Serie und alles
// andere bleibt unangetastet. Der Lade-Pfad ist die Stelle, an der ein Fehler
// echte Profildaten kosten würde.
// (friends, friendAlong, friendWait: Lumis Freunde of a first version, now Lumi's shapes)
const RETIRED_FIELDS = ['coins', 'streakLastBonus', 'friends', 'friendAlong', 'friendWait']

// Switched-off games (parent area): known games only, and never all of them.
// Saves from before the switch have none — every game stays visible.
function cleanHidden(list) {
  const ids = Array.isArray(list) ? Array.from(new Set(list.filter(id => MODULE_BY_ID[id]))) : []
  return ids.length < MODULES.length ? ids : []
}
function dropRetired(profile) {
  const out = { ...profile }
  for (const k of RETIRED_FIELDS) delete out[k]
  return out
}

export function migrateToV2(data) {
  if (data.version === 2) {
    // Ensure all profiles have all module progress keys. New fields
    // (farmBonus, playLog, the day counters of the missions) come from
    // freshProfile and ensureDay; nothing saved is overwritten.
    const profiles = {}
    for (const [id, p] of Object.entries(data.profiles || {})) {
      const progress = { ...Object.fromEntries(ALL_MODULE_IDS.map(mid => [mid, freshProgress()])), ...migrateProgress(p.progress) }
      const starsEver = Number.isFinite(p.starsEver) ? Math.max(0, p.starsEver) : 0
      // (an old save's top and bottom are read at the child's stars: what
      // they stand for now may still be wrapped)
      const stars = wardrobeStars({ starsEver }, totalStars(progress))
      profiles[id] = dropRetired({
        ...freshProfile({ id }),
        ...p,
        progress,
        hiddenGames: cleanHidden(p.hiddenGames),
        // the wardrobe: saves from before it start with Lumi wearing nothing
        outfit: cleanOutfit(p.outfit, stars),
        wardrobeSeen: knownIds(p.wardrobeSeen, stars),
        wardrobeTried: knownIds(p.wardrobeTried, stars),
        starsEver,
        // Lumi's shapes: a save from before them is offered the free first
        // choice (the chick until then); after it, the shapes its stars
        // cover come one game at a time (lib/shapes.js shapesOwed). A save
        // of the first version (Lumis Freunde, friends beside Lumi) keeps
        // the friends it chose as shapes owned.
        shapes: cleanShapes(p.shapes ?? p.friends),
        shapePicked: p.shapePicked === true,
        shape: p.shapePicked === true ? cleanShape(p.shape, p.shapes) : null,
        shapeWait: p.shapeWait === true,
        shapeOffersClosed: Number.isFinite(p.shapeOffersClosed) ? Math.max(0, p.shapeOffersClosed) : 0,
      })
      // old saves: never below the stars the child has now
      profiles[id].starsEver = profileWardrobeStars(profiles[id])
      profiles[id].outfit = wearable(profiles[id])
    }
    return {
      ...data,
      language: LANG, // chosen in lib/lang.js, not by the save
      settings: cleanSettings(data.settings),
      fullVersion: cleanFullVersion(data.fullVersion),
      profiles,
    }
  }

  // v1 → v2: old format had profiles[] array + global progress/streak
  const profiles = {}
  const oldProfilesArr = data.profiles && Array.isArray(data.profiles) ? data.profiles : []
  const globalProgress = migrateProgress(data.progress)

  if (oldProfilesArr.length > 0) {
    oldProfilesArr.forEach((p, i) => {
      const id = p.id || ('p_' + Date.now().toString(36) + '_' + i)
      const isFirst = i === 0
      profiles[id] = {
        ...freshProfile({ id }),
        name: p.name || tr('Kind', 'Child'),
        age: p.age || 5,
        avatar: p.emoji || p.avatar || '😊',
        createdAt: p.createdAt || new Date().toISOString(),
        // First profile inherits the global progress
        progress: isFirst ? globalProgress : Object.fromEntries(ALL_MODULE_IDS.map(mid => [mid, freshProgress()])),
        farmLevel: isFirst ? (data.farmLevel || 1) : 1,
        streak: isFirst ? (data.streak || { count: 0, lastDate: null }) : { count: 0, lastDate: null },
        dailyMission: isFirst ? (data.dailyMission
          ? {
              date: data.dailyMission.date,
              missions: (data.dailyMission.missions || []).map(m => ({ id: m.id, icon: m.icon })),
              completedIds: data.dailyMission.completedIds || [],
            }
          : { date: null, missions: [], completedIds: [] })
          : { date: null, missions: [], completedIds: [] },
      }
    })
  } else if (data.profile) {
    // Single profile
    const id = 'p_legacy'
    profiles[id] = {
      ...freshProfile({ id }),
      name: data.profile.name || tr('Kind', 'Child'),
      age: data.profile.age || 5,
      avatar: data.profile.emoji || data.profile.avatar || '😊',
      progress: globalProgress,
      farmLevel: data.farmLevel || 1,
      streak: data.streak || { count: 0, lastDate: null },
      dailyMission: data.dailyMission
        ? {
            date: data.dailyMission.date,
            missions: (data.dailyMission.missions || []).map(m => ({ id: m.id, icon: m.icon })),
            completedIds: data.dailyMission.completedIds || [],
          }
        : { date: null, missions: [], completedIds: [] },
    }
  }

  // Determine active profile
  let activeProfileId = Object.keys(profiles)[0] || null
  if (data.activeProfileId && profiles[data.activeProfileId]) {
    activeProfileId = data.activeProfileId
  }

  return {
    version: 2,
    screen: 'welcome',
    language: LANG,
    settings: cleanSettings(data.settings),
    fullVersion: null,
    activeProfileId,
    profiles,
    currentGame: null,
    gameResult: null,
  }
}

export const SAVE_KEY = 'lumilearn_save'

/** What goes into the browser. */
export function saveData(state) {
  return {
    version: 2,
    language: state.language,
    settings: state.settings,
    fullVersion: state.fullVersion ?? null,
    activeProfileId: state.activeProfileId,
    profiles: state.profiles,
  }
}

/**
 * What goes into a backup file: as saveData, without the PIN and without
 * the full version's code (a file that is mailed around should carry
 * neither; the parents enter the code again on a new device).
 */
export function backupData(state) {
  const { fullVersion: _fv, ...data } = saveData(state)
  return { ...data, settings: withoutPin(data.settings) }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState, (init) => {
    try {
      const saved = localStorage.getItem(SAVE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        const migrated = migrateToV2(parsed)

        // Determine starting screen
        const hasProfile = migrated.activeProfileId && migrated.profiles[migrated.activeProfileId]
        const screen = hasProfile
          ? (Object.keys(migrated.profiles).length > 1 ? 'profile' : 'home')
          : 'welcome'

        return { ...init, ...migrated, screen }
      }
    } catch { /* ignore corrupt saves */ }
    return init
  })

  // Lumi's shape for code outside React (lib/assets.js lumiArt)
  const playing = state.profiles[state.activeProfileId]
  setCurrentShape(drawnShape(playing))

  // Today's missions for the child who is playing (a new day, a new child)
  useEffect(() => {
    if (state.activeProfileId) dispatch({ type: 'ENSURE_DAILY_MISSION' })
  }, [state.activeProfileId, state.screen])

  // An own PIN of an old save, typed in plain: kept as a hash from now on
  const plainPin = state.settings?.parentPin
  useEffect(() => {
    if (typeof plainPin !== 'string') return
    let live = true
    hashPin(plainPin).then(hash => { if (live) dispatch({ type: 'MIGRATE_PIN', payload: { plain: plainPin, hash } }) }).catch(() => {})
    return () => { live = false }
  }, [plainPin])

  // The full version: asked again at most once a month when online, quietly.
  // Only a clear "not valid" ends it (lib/fullVersion.js revalidate).
  // In the Android app once Play has named the country (lib/storeRegion.js).
  const fv = state.fullVersion
  const country = useStoreCountry()
  useEffect(() => {
    let live = true
    const check = () => {
      if (!needsRevalidate(fv, Date.now()) || navigator.onLine === false) return
      revalidate(fv).then(r => { if (live) dispatch({ type: 'FULL_VERSION_CHECKED', payload: { key: fv.key, ...r } }) }).catch(() => {})
    }
    check()
    window.addEventListener('online', check)
    return () => { live = false; window.removeEventListener('online', check) }
  }, [fv?.key, fv?.lastTry, country]) // eslint-disable-line react-hooks/exhaustive-deps

  // The USA: the age signal is asked for once at every start, as the law in
  // some states wants it (lib/ageSignals.js). It changes nothing in the games.
  useEffect(() => {
    if (inUsa() && paywallOn()) checkAge().catch(() => {})
  }, [country])

  // The Android app: what Google Play holds is settled at start and when the
  // app comes back to the front (lib/playBilling.js settle) — a purchase
  // paid while the app was closed, a pending payment that has gone through,
  // one Play still waits to hear acknowledged. Quietly: it can only unlock.
  const fvRef = useRef(fv)
  fvRef.current = fv
  useEffect(() => {
    if (!isNativeApp() || !paywallOn()) return
    let live = true, running = false
    const run = () => {
      if (running || document.visibilityState === 'hidden') return
      running = true
      settlePlay(fvRef.current, { online: navigator.onLine !== false })
        .then(r => {
          if (!live || !r.ok) return
          // a purchase only Play knew of, and Play no longer names it
          if (r.fullVersion.revokedAt) dispatch({ type: 'FULL_VERSION_CHECKED', payload: { key: fvRef.current?.key, outcome: 'revoked', fullVersion: r.fullVersion } })
          else dispatch({ type: 'FULL_VERSION_SET', payload: r.fullVersion })
        })
        .catch(() => {})
        .finally(() => { running = false })
    }
    run()
    document.addEventListener('visibilitychange', run)
    return () => { live = false; document.removeEventListener('visibilitychange', run) }
  }, [])

  // Bought in another window: the checkout opens in a new one, and Stripe
  // sends the parents back into THAT one, where the code is activated and
  // saved. This window would not know, and its next save would write its
  // own "no code" over it. So it takes over a code another window of this
  // device has saved (the same save a reload would read), while it has
  // none itself. Never the other way round: nothing is removed from here.
  useEffect(() => {
    const onStorage = e => {
      if (e.key !== SAVE_KEY || !e.newValue || hasCode(fv)) return
      try {
        const other = cleanFullVersion(JSON.parse(e.newValue)?.fullVersion)
        if (hasCode(other)) dispatch({ type: 'FULL_VERSION_SET', payload: other })
      } catch { /* not a save */ }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [fv?.key, fv?.revokedAt]) // eslint-disable-line react-hooks/exhaustive-deps

  // Lumi's voice volume (parent area)
  useEffect(() => {
    narrator.setVoiceVolume?.(state.settings?.voiceVolume ?? 1)
  }, [state.settings?.voiceVolume])

  useEffect(() => {
    let ok = true
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData(state)))
    } catch {
      // Storage full or blocked. This used to be swallowed: the child played
      // on and after a reload everything was gone. Now the parent area and
      // the home screen say so.
      ok = false
    }
    dispatch({ type: 'SAVE_STATUS', payload: ok })
  }, [state.language, state.settings, state.fullVersion, state.activeProfileId, state.profiles]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  return useContext(AppContext)
}
