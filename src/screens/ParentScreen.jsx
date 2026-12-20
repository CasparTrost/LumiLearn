import { useState, useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useApp, MAX_LEVELS, hasLevels, liveStreak, todayStr, backupData } from '../AppContext.jsx'
import { PxIcon } from '../components/PixelUI.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { useMusic } from '../components/MusicControls.jsx'
import { AGES } from './ProfileScreen.jsx'
import { ChildLumi } from '../components/ShapeFigure.jsx'
import { MODULES, WORLDS, moduleTitle, sortForAge } from '../modules.js'
import { ENGLISH_ENABLED } from '../i18n.js'
import { readStore, removeStore } from '../hooks/safeStorage.js'
import { useFocusTrap } from '../hooks/useFocusTrap.js'
import LearningReport from '../components/LearningReport.jsx'
import Gate, { useSideways } from '../components/ParentGate.jsx'
import { verifyPin, hashPin, hasOwnPin } from '../lib/pin.js'
import { albumDeleteProfile } from '../lib/album.js'
import { wipeDevice } from '../lib/deviceData.js'
import FullVersionPanel from '../components/FullVersionPanel.jsx'
import { openLegal } from '../components/LegalView.jsx'
import { deactivate, hasFullVersion, isFree, paywallOn, FREE_GAMES } from '../lib/fullVersion.js'
import { saveNative } from '../lib/nativeFiles.js'
import { maybeAskForReview } from '../lib/storeReview.js'
import '../styles/parent.css'

// The pages Impressum, Datenschutz, AGB and Lizenzen (public/*.html), next
// to the app; tapped here they open inside the app over the parent area
// (LegalView). "Vertrag widerrufen" is a page with a form the browser has to
// send (§ 356a BGB): its link opens the page itself.
const LEGAL = [
  ['impressum.html', 'Impressum'],
  ['datenschutz.html', 'Datenschutzerklärung'],
  ['agb.html', 'AGB und Kundeninformationen'],
  ['widerruf.html', 'Vertrag widerrufen'],
  ['lizenzen.html', 'Lizenzen (Schriften und Programmteile)'],
]
const legalHref = f => `${import.meta.env.BASE_URL}${f}`

/**
 * The parts of the parent area, one tab each. It used to be one long page
 * (children, full version, report, settings, 24 games, PIN, backup, error
 * log, resets, legal: some 9000 px on a phone); now every setting is at
 * most two taps away: the tab, then the thing itself (or its fold).
 * `short` is the label with soft hyphens, for the narrow tabs of a phone;
 * "Vollversion" only with the paywall on (nothing about buying without it).
 */
export const AREAS = [
  { id: 'kids',     icon: '🧒', label: 'Kinder' },
  { id: 'games',    icon: '🎮', label: 'Spiele' },
  { id: 'settings', icon: '⚙️', label: 'Einstellungen', short: 'Einstel\u00adlungen' },
  { id: 'full',     icon: '⭐', label: 'Vollversion', short: 'Voll\u00adversion', paywall: true },
  { id: 'data',     icon: '💾', label: 'Daten & Recht' },
]
export const shownAreas = () => AREAS.filter(a => !a.paywall || paywallOn())

// ── Styles of the parent area: pixel panels, ink text, ≥4.5:1 contrast ──
const H3 = { fontFamily:'var(--font-heading)', fontSize:19, fontWeight:700, color:'var(--px-ink)', margin:0, display:'flex', alignItems:'center', gap:8 }
const SMALL = { fontFamily:'var(--font-body)', fontSize:15, fontWeight:600, color:'var(--text-secondary)' }
const INK = { ...SMALL, color:'var(--px-ink)' }
const INPUT = {
  padding:'8px 10px', minHeight:48, borderRadius:8, border:'3px solid var(--px-ink)',
  background:'var(--px-parch-light)', color:'var(--px-ink)', fontFamily:'var(--font-heading)', fontSize:16,
}

const minutes = ms => Math.round((ms ?? 0) / 60000)
// todayStr() is for today only; the play log of the last seven days
function localDate(d) {
  const pad = x => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function weekMs(profile) {
  let ms = 0
  for (let i = 0; i < 7; i++) {
    const d = new Date(); d.setDate(d.getDate() - i)
    ms += profile.playLog?.[localDate(d)]?.ms ?? 0
  }
  return ms
}

// ── A part of a tab: a parchment card with an icon, a title and one line
// of plain language under it ─────────────────────────────────────────────
function Card({ icon, title, hint, children, danger = false, id }) {
  const headId = id ? `${id}-title` : undefined
  return (
    <section className={`px-panel pa-card${danger ? ' pa-card--danger' : ''}`} aria-labelledby={headId}>
      {title && <h3 id={headId} style={H3}>{icon && <span aria-hidden="true">{icon}</span>}{title}</h3>}
      {hint && <p style={{ ...SMALL, margin:'4px 0 0' }}>{hint}</p>}
      {children && <div style={{ marginTop: title || hint ? 12 : 0 }}>{children}</div>}
    </section>
  )
}

// A fold (native <details>): the summary is a big button-like row
function Fold({ summary, children, className = '', summaryProps = {}, ...rest }) {
  return (
    <details className={`pa-fold ${className}`} {...rest}>
      <summary className="pa-fold-summary" {...summaryProps}>
        <span className="pa-chevron" aria-hidden="true">▸</span>
        {summary}
      </summary>
      <div className="pa-fold-body">{children}</div>
    </details>
  )
}

// ── Edit a child's profile (moved here from the children's switcher) ──────
function EditProfile({ profile, onSave, onCancel }) {
  const [name, setName]     = useState(profile.name)
  const [age, setAge]       = useState(profile.age)
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:12, marginTop:12 }}>
      <label style={{ display:'flex', flexDirection:'column', gap:4 }}>
        <span style={SMALL}>Name</span>
        <input type="text" value={name} maxLength={20} onChange={e => setName(e.target.value)} style={INPUT} />
      </label>
      <div role="group" aria-label="Alter">
        <div style={{ ...SMALL, marginBottom:4 }}>Alter</div>
        <div style={{ display:'flex', gap:8 }}>
          {AGES.map(a => (
            <button key={a} className={`px-btn ${age === a ? 'px-btn--gold' : 'px-btn--parch'}`} onClick={() => setAge(a)}
              aria-pressed={age === a} style={{ flex:1, minHeight:48, fontSize:20 }}>{a}</button>
          ))}
        </div>
      </div>
      {/* (the child's picture is its Lumi: the child chooses it in the app) */}
      <div style={{ display:'flex', gap:10 }}>
        <button className="px-btn px-btn--parch px-btn--md" onClick={onCancel} style={{ flex:1 }}>Abbrechen</button>
        <button className="px-btn px-btn--green px-btn--md" disabled={!name.trim()} style={{ flex:1 }}
          onClick={() => name.trim() && onSave({ name: name.trim(), age })}>Speichern</button>
      </div>
    </div>
  )
}

// ── Which child the tabs "Kinder" and "Spiele" are about ─────────────────
function ChildPicker({ overview, viewId, onPick }) {
  if (overview.length < 2) return null
  return (
    <div role="group" aria-label="Kind wählen" className="pa-kids">
      {overview.map(o => (
        <button key={o.p.id} className={`px-btn pa-kid ${o.p.id === viewId ? 'px-btn--gold' : 'px-btn--parch'}`}
          aria-pressed={o.p.id === viewId} onClick={() => onPick(o.p.id)}>
          <ChildLumi profile={o.p} size={36} />
          <span style={{ display:'flex', flexDirection:'column', alignItems:'flex-start', minWidth:0 }}>
            <span className="pa-kid-name">{o.p.name}</span>
            <span className="pa-kid-sub">heute {o.today} Min.</span>
          </span>
        </button>
      ))}
    </div>
  )
}

function Stat({ icon, value, label }) {
  return (
    <div className="pa-stat">
      <span aria-hidden="true" style={{ fontSize:22 }}>{icon}</span>
      <span style={{ minWidth:0 }}>
        <span className="pa-stat-value">{value}</span>
        <span className="pa-stat-label">{label}</span>
      </span>
    </div>
  )
}

/**
 * The parent area once the gate is passed: the tabs and their parts.
 * Exported for the tests (tests/unit/parentArea.test.js), which render it
 * on its own, tab by tab; ParentScreen puts it over the app.
 */
export function ParentArea({ onClose, focus = null, initialTab = null, dialogRef = null }) {
  const { state, dispatch } = useApp()
  const music = useMusic()
  const profiles = Object.values(state.profiles ?? {})
  const [viewId, setViewId] = useState(state.activeProfileId ?? profiles[0]?.id)
  const view = state.profiles?.[viewId] ?? profiles[0]
  const progress = view?.progress ?? {}
  const pinIsDefault = !hasOwnPin(state.settings)
  const areas = shownAreas()

  // Android app: Google Play's rating dialog, a moment after a parent opened
  // this area, for a family that has played on three days (lib/storeReview.js).
  // Not when the area was opened to buy the full version.
  useEffect(() => {
    if (focus === 'fullversion') return undefined
    const t = setTimeout(() => { maybeAskForReview(Object.values(state.profiles ?? {})) }, 1500)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [tab, setTab] = useState(() => {
    const want = initialTab ?? (focus === 'fullversion' ? 'full' : 'kids')
    return areas.some(a => a.id === want) ? want : 'kids'
  })
  const [toast, setToast] = useState(null)
  const [confirm, setConfirm] = useState(null)   // { title, text, yesLabel, onYes }
  const [editing, setEditing] = useState(false)
  // ErrorBoundary.jsx has always written crashes here for "parent panel
  // debugging" per its own comment — nothing ever read it back until now.
  const [errorLog, setErrorLog] = useState(() => {
    try { return JSON.parse(readStore('lumilearn_errors', '[]')) } catch { return [] }
  })
  // PIN change state
  const [showPinChange, setShowPinChange] = useState(false)
  const [pinCurrent, setPinCurrent] = useState('')
  const [pinNew, setPinNew] = useState('')
  const [pinRepeat, setPinRepeat] = useState('')
  const [pinError, setPinError] = useState('')
  const fileRef = useRef(null)
  const fullRef = useRef(null)
  const bodyRef = useRef(null)
  const tabRefs = useRef({})
  // a phone held sideways: the tabs stand on the left (styles/parent.css)
  const sideways = useSideways()

  const toastTimer = useRef(null)
  const showToast = (msg) => { setToast(msg); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(null), 2400) }
  useEffect(() => () => clearTimeout(toastTimer.current), [])

  // another tab starts at its top
  const go = (id, { focusTab = false } = {}) => {
    setTab(id); setEditing(false)
    if (bodyRef.current) bodyRef.current.scrollTop = 0
    if (focusTab) tabRefs.current[id]?.focus()
  }
  // the tabs as one control: arrow keys, Home and End move between them
  const onTabKey = e => {
    const i = areas.findIndex(a => a.id === tab)
    const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: areas.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    go(areas[(next + areas.length) % areas.length].id, { focusTab: true })
  }

  const name = view?.name ?? 'Kind'
  const pickChild = id => { setViewId(id); setEditing(false) }

  // Resetting a game took one tap on a red button next to the level select.
  const resetModule = (id) => setConfirm({
    title: `${moduleTitle(id)} zurücksetzen?`,
    text: `Alle Sterne und Level von ${name} in diesem Spiel werden gelöscht. Tolubis Sachen im Kleiderschrank und Tolubis Figuren bleiben.`,
    yesLabel: 'Zurücksetzen',
    onYes: () => { dispatch({ type: 'RESET_MODULE', payload: { id, profileId: view.id } }); showToast(`${moduleTitle(id)} zurückgesetzt`) },
  })

  // Switched-off games disappear from the child's home screen and missions
  const hiddenGames = view?.hiddenGames ?? []
  const shownCount = MODULES.length - MODULES.filter(m => hiddenGames.includes(m.id)).length
  const full = hasFullVersion(state.fullVersion)
  const setGameShown = (id, shown) => {
    dispatch({ type: 'SET_GAME_HIDDEN', payload: { id, hidden: !shown, profileId: view.id } })
    showToast(shown ? `${moduleTitle(id)} wird wieder gezeigt` : `${moduleTitle(id)} ausgeblendet`)
  }

  const setModuleLevel = (id, level) => {
    dispatch({ type: 'SET_MODULE_LEVEL', payload: { id, level, profileId: view.id } })
    showToast(`${moduleTitle(id)}: Start bei Level ${level}`)
  }

  // A child's pictures in the Mal-Atelier (the wall and the own pages made
  // from photos) go with it: they live in IndexedDB, not in the save
  const deletePictures = id => albumDeleteProfile(id).catch(() => showToast('Die Bilder im Mal-Atelier konnten nicht gelöscht werden'))

  const deleteProfile = (p) => setConfirm({
    title: `${p.name} löschen?`,
    text: `Das Profil und alle Spielstände, Sterne und Sticker von ${p.name} werden gelöscht, dazu alle Bilder von ${p.name} im Mal-Atelier: die gemalten Bilder an der Wand und die eigenen Vorlagen aus Fotos. Das lässt sich nicht rückgängig machen.`,
    yesLabel: 'Löschen',
    onYes: () => {
      deletePictures(p.id)
      dispatch({ type: 'DELETE_PROFILE', payload: p.id })
      showToast(`${p.name} gelöscht`)
      if (p.id === viewId) setViewId(profiles.find(x => x.id !== p.id)?.id)
      if (profiles.length <= 1) onClose()
    },
  })

  const resetProfile = () => setConfirm({
    title: `${name} komplett zurücksetzen?`,
    text: `Alle Spielstände, Sterne, die Serie, die Sticker, Tolubis Sachen im Kleiderschrank, Tolubis Figuren und alle Bilder im Mal-Atelier (die Wand und die eigenen Vorlagen aus Fotos) von ${name} werden gelöscht; danach sucht sich ${name} Tolubi neu aus. Andere Kinder sind nicht betroffen.`,
    yesLabel: 'Zurücksetzen',
    onYes: () => { deletePictures(view.id); dispatch({ type: 'RESET_PROFILE', payload: view.id }); showToast(`${name} zurückgesetzt`) },
  })

  // Everything of the family in this browser, then the app starts anew
  // (the welcome screen). The offline copy of the app stays: it holds no
  // data of the children (lib/deviceData.js).
  const wipeAll = () => setConfirm({
    title: 'Alle Daten auf diesem Gerät löschen?',
    text: `Gelöscht werden alle Kinder (${profiles.length}) mit ihren Spielständen, Sternen und Stickern, alle Bilder im Mal-Atelier mit den eigenen Vorlagen aus Fotos, die Einstellungen, die Eltern-PIN und das Fehler-Log${paywallOn() && state.fullVersion?.key ? ', dazu der Code der Vollversion auf diesem Gerät (er lässt sich mit der Kauf-E-Mail wieder eingeben)' : ''}. Danach startet Tolubi wie beim ersten Mal. Das lässt sich nicht rückgängig machen; eine Sicherung vorher bewahrt die Spielstände auf.`,
    yesLabel: 'Alles löschen',
    onYes: async () => {
      // the code's activation on this device is let go first (best effort)
      await deactivate(state.fullVersion).catch(() => false)
      await wipeDevice()
      window.location.replace(import.meta.env.BASE_URL)
    },
  })

  const handlePinChange = async () => {
    setPinError('')
    // without an own PIN yet there is nothing to confirm
    if (!pinIsDefault && !(await verifyPin(state.settings, pinCurrent).catch(() => false))) { setPinError('Die aktuelle PIN stimmt nicht'); return }
    if (!/^\d{4}$/.test(pinNew)) { setPinError('Die PIN muss 4 Ziffern haben'); return }
    if (pinNew !== pinRepeat) { setPinError('Die beiden PINs sind nicht gleich'); return }
    const hash = await hashPin(pinNew).catch(() => null)
    if (!hash) { setPinError('Die PIN konnte nicht gespeichert werden'); return }
    dispatch({ type: 'SET_PARENT_PIN', payload: hash })
    setPinCurrent(''); setPinNew(''); setPinRepeat(''); setShowPinChange(false)
    showToast('PIN geändert')
  }

  // Backup: the progress lives only in this browser. Without the PIN
  // (a file that is mailed around should not carry it) and without the
  // Mal-Atelier's pictures (IndexedDB).
  const exportSave = async () => {
    const blob = new Blob([JSON.stringify(backupData(state), null, 1)], { type: 'application/json' })
    // the Android app has no downloads: Android's "save as" screen (lib/nativeFiles.js)
    const native = await saveNative(blob, `tolubi-sicherung-${todayStr()}.json`, 'application/json').catch(() => null)
    if (native) { if (native === 'saved') showToast('Sicherung gespeichert'); return }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `tolubi-sicherung-${todayStr()}.json`
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const importSave = (file) => {
    if (!file) return
    file.text().then(txt => {
      let data
      try { data = JSON.parse(txt) } catch { showToast('Die Datei ist keine Tolubi-Sicherung'); return }
      if (!data?.profiles) { showToast('Die Datei ist keine Tolubi-Sicherung'); return }
      setConfirm({
        title: 'Sicherung laden?',
        text: 'Der jetzige Spielstand aller Kinder wird durch die Sicherung ersetzt. Die Eltern-PIN dieses Geräts bleibt.',
        yesLabel: 'Laden',
        onYes: () => { dispatch({ type: 'IMPORT_SAVE', payload: data }); onClose() },
      })
    })
  }

  const overview = useMemo(() => profiles.map(p => {
    const prog = p.progress ?? {}
    const stars = Object.values(prog).reduce((s, m) => s + Object.values(m?.levelStars ?? {}).reduce((a, b) => a + (b ?? 0), 0), 0)
    const mastered = Object.values(prog).filter(m => m?.completed).length
    // games where the last rounds went badly: worth playing together
    const struggling = Object.entries(prog).filter(([, m]) => (m?.plays ?? 0) >= 2 && (m?.lastStars ?? 3) <= 1).map(([id]) => moduleTitle(id))
    const last = p.lastPlayed?.ts ? new Date(p.lastPlayed.ts) : null
    return {
      p, stars, mastered, struggling,
      hidden: MODULES.filter(m => (p.hiddenGames ?? []).includes(m.id)).length,
      today: minutes(p.playLog?.[todayStr()]?.ms), gamesToday: p.playLog?.[todayStr()]?.games ?? 0,
      week: minutes(weekMs(p)),
      last: last ? `${last.toLocaleDateString('de-DE')} · ${moduleTitle(p.lastPlayed.moduleId)}` : 'noch nicht gespielt',
      streak: liveStreak(p.streak),
    }
  }), [state.profiles]) // eslint-disable-line react-hooks/exhaustive-deps
  const o = overview.find(x => x.p.id === view?.id)
  const noChild = <Card icon="🧒" title="Noch kein Kind" hint="Ein Kind legst du auf dem Startbildschirm an." />

  // ── Tab "Kinder": how the child is doing, the learning report, the profile
  const kidsTab = !view || !o ? noChild : (
    <>
      <ChildPicker overview={overview} viewId={view.id} onPick={pickChild} />
      <section className="px-panel pa-card" aria-label={`So geht es ${o.p.name}`}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <ChildLumi profile={o.p} size={56} />
          <div style={{ flex:1, minWidth:0 }}>
            <h3 style={{ ...H3, fontSize:21, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', display:'block' }}>
              {o.p.name}{o.p.age ? `, ${o.p.age} Jahre` : ''}
            </h3>
            <div style={SMALL}>Zuletzt: {o.last}</div>
          </div>
        </div>
        <div className="pa-stats">
          <Stat icon="⏱️" value={`${o.today} Min.`} label={`heute, ${o.gamesToday}\u00a0${o.gamesToday === 1 ? 'Runde' : 'Runden'}`} />
          <Stat icon="📅" value={`${o.week} Min.`} label="letzte 7 Tage" />
          <Stat icon="⭐" value={o.stars} label="Sterne" />
          <Stat icon="🏆" value={`${o.mastered} von ${MODULES.length}`} label="gemeistert" />
          <Stat icon="🔥" value={o.streak ? `${o.streak} ${o.streak === 1 ? 'Tag' : 'Tage'}` : '–'} label={o.streak ? 'in Folge gespielt' : 'gerade keine Serie'} />
        </div>
        {o.struggling.length > 0 && (
          <div className="pa-note">
            <span aria-hidden="true">💡</span>
            <span>Fällt gerade schwer: <strong>{o.struggling.join(', ')}</strong>. Gemeinsam spielen hilft.</span>
          </div>
        )}
        {o.hidden > 0 && (
          <div className="pa-note pa-note--plain">
            <span aria-hidden="true">🙈</span>
            <span style={{ flex:1 }}>{o.hidden} {o.hidden === 1 ? 'Spiel ist' : 'Spiele sind'} ausgeblendet.</span>
            <button className="px-btn px-btn--parch px-btn--sm" onClick={() => go('games')}>Spiele ansehen</button>
          </div>
        )}
      </section>

      {/* Name, age, starting over, deleting: folded, right under the numbers */}
      <Fold className="px-panel pa-world" data-profile
        summary={<>
          <span aria-hidden="true">✏️</span>
          <span style={{ flex:1 }}>{name} verwalten</span>
          <span className="pa-count">Name, Alter, löschen</span>
        </>}>
        {editing ? (
          <EditProfile key={view.id} profile={view} onCancel={() => setEditing(false)}
            onSave={data => { dispatch({ type: 'UPDATE_PROFILE', payload: { id: view.id, ...data } }); setEditing(false); showToast('Gespeichert') }} />
        ) : (
          <button className="px-btn px-btn--parch px-btn--md" onClick={() => setEditing(true)}>✏️ Name und Alter ändern</button>
        )}
        {/* Full reset — scoped to one child. RESET_ALL used to be
            dispatched here, which wipes every profile in the whole family. */}
        <div className="pa-danger-zone" role="group" aria-label={`${name} zurücksetzen oder löschen`}>
          <div className="pa-danger-row">
            <div style={{ flex:'1 1 200px' }}>
              <div style={{ ...INK, fontWeight:800 }}>{name} zurücksetzen</div>
              <div style={SMALL}>Fängt bei null an: Spielstände, Sterne, Sticker und Bilder von {name} sind weg. Andere Kinder bleiben.</div>
            </div>
            <button className="px-btn px-btn--red px-btn--sm" onClick={resetProfile}>{name} zurücksetzen</button>
          </div>
          <div className="pa-danger-row">
            <div style={{ flex:'1 1 200px' }}>
              <div style={{ ...INK, fontWeight:800 }}>{name} löschen</div>
              <div style={SMALL}>Das Profil verschwindet ganz, mit allen Bildern im Mal-Atelier.</div>
            </div>
            <button className="px-btn px-btn--red px-btn--sm" onClick={() => deleteProfile(view)}>🗑️ {name} löschen</button>
          </div>
        </div>
      </Fold>

      {/* Lernbericht des gewählten Kindes */}
      <LearningReport profile={view} />
    </>
  )

  // ── Tab "Spiele": on/off per game, by world; level and reset folded away
  const gamesTab = !view ? noChild : (
    <>
      <ChildPicker overview={overview} viewId={view.id} onPick={pickChild} />
      <Card icon="🎮" title={`Spiele von ${name}`}
        hint={`Aus heißt: ${name} sieht das Spiel nicht auf der Startseite. Sterne bleiben erhalten. Ein Spiel bleibt immer an${full ? '' : ', ohne Vollversion ein freies'}.`}>
        <div style={{ ...INK, fontWeight:800 }} aria-live="polite">{shownCount} von {MODULES.length} Spielen an</div>
      </Card>
      {/* in the worlds and the order of the child's home screen, each in its fold */}
      {WORLDS.map(w => {
        const mods = sortForAge(MODULES.filter(m => m.world === w.id), view)
        const on = mods.filter(m => !hiddenGames.includes(m.id)).length
        return (
          <Fold key={w.id} className="px-panel pa-world" data-world={w.id}
            summary={<>
              <span aria-hidden="true">{w.emoji}</span>
              <span style={{ flex:1 }}>{w.label}</span>
              <span className="pa-count">{on} von {mods.length} an</span>
            </>}>
            <ul className="pa-games">
              {mods.map(({ id, title }) => {
                const prog = progress[id]
                const curLv = prog?.currentLevel ?? 1
                const maxLv = MAX_LEVELS[id] ?? 10
                const stars = Object.values(prog?.levelStars ?? {}).reduce((a,b) => a+b, 0)
                const shown = !hiddenGames.includes(id)
                // one game always stays on; in the free version one free game
                const lastFree = !full && isFree(id) && FREE_GAMES.filter(g => !hiddenGames.includes(g)).length <= 1
                const last = shown && (shownCount <= 1 || lastFree)
                const needsFull = !full && !isFree(id)
                return (
                  <li key={id} className="pa-game" data-shown={shown}>
                    <div className="pa-game-main">
                      <button className={`px-btn pa-switch ${shown ? 'px-btn--green' : 'px-btn--parch'}`}
                        role="switch" aria-checked={shown} aria-label={`${title} anzeigen`}
                        disabled={last} title={last ? (lastFree ? 'Ein freies Spiel bleibt immer an' : 'Ein Spiel bleibt immer an') : undefined}
                        onClick={() => setGameShown(id, !shown)}>
                        {shown ? 'An' : 'Aus'}
                      </button>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div className="pa-game-title">{title}{prog?.completed && hasLevels(id) ? ' 🏆' : ''}</div>
                        <div style={{ ...SMALL, fontSize:14, color: shown ? SMALL.color : 'var(--px-ink)' }}>
                          {shown ? '' : 'Ausgeblendet · '}{needsFull ? 'Vollversion · ' : ''}{hasLevels(id) ? `Level ${curLv} von ${maxLv} · ${stars} ⭐` : 'ohne Level'}
                        </div>
                      </div>
                    </div>
                    <Fold className="pa-game-more"
                      summaryProps={{ 'data-game-details': id, 'aria-label': `${title}: ${hasLevels(id) ? 'Level und ' : ''}Zurücksetzen` }}
                      summary={<span>{hasLevels(id) ? 'Level' : 'Mehr'}</span>}>
                      {hasLevels(id) && (
                        <label className="pa-level">
                          <span style={INK}>Startet bei Level</span>
                          {/* numbers only: "Level 1" options squeezed the game's name */}
                          <select value={curLv} aria-label={`${title}: Start-Level`}
                            onChange={e => setModuleLevel(id, parseInt(e.target.value, 10))} style={{ ...INPUT, width:76 }}>
                            {Array.from({length: maxLv}, (_,i) => i+1).map(l => (
                              <option key={l} value={l}>{l}</option>
                            ))}
                          </select>
                          <span style={{ ...SMALL, flexBasis:'100%' }}>Sterne bleiben dabei erhalten.</span>
                        </label>
                      )}
                      <button className="px-btn px-btn--parch px-btn--sm" onClick={() => resetModule(id)} aria-label={`${title} zurücksetzen`}>
                        🔄 Spiel zurücksetzen
                      </button>
                    </Fold>
                  </li>
                )
              })}
            </ul>
          </Fold>
        )
      })}
    </>
  )

  // ── Tab "Einstellungen": for every child on this device ─────────────────
  const limit = state.settings?.dailyLimitMin ?? 0
  const settingsTab = (
    <>
      <Card id="pa-sound" icon="🔊" title="Ton" hint="Gilt für alle Kinder auf diesem Gerät.">
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div className="pa-row">
            <span className="pa-row-label">🎵 Musik</span>
            <button className={`px-btn px-btn--sm pa-switch ${music.enabled ? 'px-btn--green' : 'px-btn--parch'}`}
              role="switch" aria-checked={music.enabled} aria-label="Musik" onClick={() => music.setEnabled(!music.enabled)}>
              {music.enabled ? 'An' : 'Aus'}
            </button>
            <input type="range" min={0} max={0.5} step={0.01} value={music.volume} aria-label="Lautstärke der Musik"
              onChange={e => music.setVolume(parseFloat(e.target.value))} className="pa-range" />
          </div>
          <div className="pa-row">
            <span className="pa-row-label">🗣️ Tolubis Stimme</span>
            <span style={SMALL} aria-hidden="true">leise</span>
            <input type="range" min={0.2} max={1} step={0.05} value={state.settings?.voiceVolume ?? 1} aria-label="Lautstärke von Tolubis Stimme"
              onChange={e => dispatch({ type: 'SET_SETTING', payload: { voiceVolume: parseFloat(e.target.value) } })} className="pa-range" />
            <span style={SMALL} aria-hidden="true">laut</span>
          </div>
        </div>
      </Card>
      <Card id="pa-time" icon="⏱️" title="Spielzeit am Tag"
        hint="Ist die Zeit um, sagt Tolubi „Für heute ist Schluss“. Eine laufende Runde wird nicht unterbrochen.">
        <div role="radiogroup" aria-label="Spielzeit am Tag" className="pa-chips">
          {[0, 15, 20, 30, 45, 60, 90].map(m => (
            <button key={m} role="radio" aria-checked={limit === m}
              className={`px-btn px-btn--sm ${limit === m ? 'px-btn--gold' : 'px-btn--parch'}`}
              onClick={() => dispatch({ type: 'SET_SETTING', payload: { dailyLimitMin: m } })}>
              {m ? `${m} Min.` : 'ohne Grenze'}
            </button>
          ))}
        </div>
      </Card>
      {ENGLISH_ENABLED && (
        <Card id="pa-lang" icon="🔤" title="Sprache">
          <select value={state.language} aria-label="Sprache" style={INPUT} onChange={e => dispatch({ type: 'SET_LANGUAGE', payload: e.target.value })}>
            <option value="de">Deutsch</option>
            <option value="en">English</option>
          </select>
        </Card>
      )}
      {/* PIN ändern */}
      <Card id="pa-pin" icon="🔑" title={`Eltern-PIN ${pinIsDefault ? 'festlegen' : 'ändern'}`}
        hint={pinIsDefault ? 'Noch keine eigene PIN: der Elternbereich fragt eine Rechenaufgabe. Mit einer PIN kommen nur Erwachsene hinein.' : 'Die PIN schützt den Elternbereich.'}>
        <button className="px-btn px-btn--parch px-btn--md" aria-expanded={showPinChange} onClick={() => { setShowPinChange(v => !v); setPinError('') }}>
          {showPinChange ? 'Abbrechen' : pinIsDefault ? 'PIN festlegen' : 'PIN ändern'}
        </button>
        <AnimatePresence>
          {showPinChange && (
            <motion.div initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} style={{ overflow:'hidden' }}>
              <div style={{ display:'flex', flexDirection:'column', gap:10, marginTop:12 }}>
                {[
                  ...(pinIsDefault ? [] : [{ label:'Aktuelle PIN', value:pinCurrent, setter:setPinCurrent }]),
                  { label:'Neue PIN (4 Ziffern)', value:pinNew, setter:setPinNew },
                  { label:'Neue PIN wiederholen', value:pinRepeat, setter:setPinRepeat },
                ].map(({ label, value, setter }) => (
                  <label key={label} style={{ display:'flex', flexDirection:'column', gap:4 }}>
                    <span style={SMALL}>{label}</span>
                    <input type="password" inputMode="numeric" value={value} maxLength={4}
                      onChange={e => setter(e.target.value.replace(/\D/g,'').slice(0,4))}
                      style={{ ...INPUT, letterSpacing:8, fontSize:20 }} />
                  </label>
                ))}
                {pinError && <div role="alert" style={{ ...SMALL, color:'#a02c1f' }}>⚠️ {pinError}</div>}
                <button className="px-btn px-btn--green px-btn--md" onClick={handlePinChange}>
                  PIN speichern
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </>
  )

  // ── Tab "Vollversion" (only with the paywall on) ─────────────────────────
  const fullTab = (
    <>
      {/* Vollversion: what it holds, the price, buying, the code (only with the paywall on) */}
      <FullVersionPanel ref={fullRef} onToast={showToast} onConfirm={setConfirm} />
      <p style={{ ...SMALL, margin:'0 4px 14px' }}>
        Einen Kauf widerrufen: <a href={legalHref('widerruf.html')} style={{ color:'var(--px-ink)', fontWeight:800 }}>Vertrag widerrufen</a>.
        Alle Rechtstexte stehen unter <button className="pa-link" onClick={() => go('data')}>Daten & Recht</button>.
      </p>
    </>
  )

  // ── Tab "Daten & Recht": backup, legal, error log, deleting everything ──
  const dataTab = (
    <>
      {/* Sicherung */}
      <Card id="pa-backup" icon="💾" title="Sicherung"
        hint={`Der Fortschritt liegt nur in diesem Browser. Eine Sicherung bewahrt ihn auf, etwa für ein neues Gerät.`}>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
          <button className="px-btn px-btn--parch px-btn--md" onClick={exportSave}>Sicherung herunterladen</button>
          <button className="px-btn px-btn--parch px-btn--md" onClick={() => fileRef.current?.click()}>Sicherung laden</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden
            onChange={e => { importSave(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        <p style={{ ...SMALL, margin:'10px 0 0' }}>Sie enthält die Kinder und ihre Spielstände, nicht die Bilder im Mal-Atelier{paywallOn() ? ', nicht die Eltern-PIN und nicht den Code der Vollversion' : ' und nicht die Eltern-PIN'}.</p>
      </Card>

      {/* Rechtliches: plain pages next to the app (no other server) */}
      <Card id="pa-legal" icon="⚖️" title="Rechtliches">
        <div style={{ ...SMALL, marginBottom:10 }}>
          {paywallOn()
            ? 'Tolubi speichert alles nur auf diesem Gerät: kein Konto, keine Werbung, kein Tracking. Nur der Code der Vollversion wird beim Freischalten und danach etwa einmal im Monat bei unserem Lizenzserver geprüft. Gekauft wird beim Anbieter von Tolubi (siehe Impressum), bezahlt über Stripe.'
            : 'Tolubi speichert alles nur auf diesem Gerät und schickt nichts an andere Server: kein Konto, keine Werbung, kein Tracking.'}
        </div>
        {paywallOn() && (
          <div style={{ ...SMALL, marginBottom:10 }}>
            Für den Kauf gelten die AGB und Kundeninformationen mit der Widerrufsbelehrung. Unter „Vertrag widerrufen“ lässt sich ein Kauf online widerrufen; das Formular dort schickt Name, Angaben zum Vertrag und E-Mail-Adresse an unseren Server.
          </div>
        )}
        <nav aria-label="Rechtliches" className="pa-legal">
          {LEGAL.map(([file, label]) => (
            <a key={file} href={legalHref(file)} onClick={openLegal} className="px-btn px-btn--parch px-btn--sm"
              style={{ textDecoration:'none', color:'var(--px-ink)' }}>{label}</a>
          ))}
        </nav>
      </Card>

      {/* Error log — collected by ErrorBoundary.jsx whenever a game
          crashes, previously never surfaced anywhere. */}
      <Fold className="px-panel pa-world" data-error-log
        summary={<>
          <span aria-hidden="true">🐞</span>
          <span style={{ flex:1 }}>Fehler-Log</span>
          <span className="pa-count">{errorLog.length ? `${errorLog.length} ${errorLog.length === 1 ? 'Eintrag' : 'Einträge'}` : 'leer'}</span>
        </>}>
        <p style={{ ...SMALL, margin:'0 0 10px' }}>Stürzt ein Spiel ab, steht es hier. Hilfreich, wenn du uns einen Fehler meldest.</p>
        {errorLog.length === 0 ? (
          <div style={SMALL}>Keine Fehler aufgezeichnet.</div>
        ) : (
          <>
            <div style={{ display:'flex', flexDirection:'column', gap:8, maxHeight:280, overflowY:'auto' }}>
              {errorLog.map((e, i) => (
                <div key={i} style={{ border:'2px solid var(--px-parch-dark)', borderRadius:8, padding:'8px 10px', background:'var(--px-parch-light)' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', gap:8, fontFamily:'var(--font-heading)', fontSize:14, color:'var(--px-ink)', fontWeight:700 }}>
                    <span>{e.module === 'app' ? 'Außerhalb eines Spiels' : moduleTitle(e.module) ?? 'Unbekannt'}</span>
                    <span style={{ ...SMALL, fontSize:13 }}>{e.ts ? new Date(e.ts).toLocaleString('de-DE') : ''}</span>
                  </div>
                  <div style={{ ...SMALL, fontSize:14, wordBreak:'break-word' }}>{e.message || 'Unbekannter Fehler'}</div>
                </div>
              ))}
            </div>
            <button className="px-btn px-btn--parch px-btn--sm" style={{ marginTop:10 }}
              onClick={() => { removeStore('lumilearn_errors'); setErrorLog([]); showToast('Fehler-Log geleert') }}>
              🗑️ Log leeren
            </button>
          </>
        )}
      </Fold>

      {/* Everything on this device: set apart, at the very end */}
      <Card id="pa-wipe" danger icon="⚠️" title="Alle Daten auf diesem Gerät löschen"
        hint="Löscht alles, was Tolubi in diesem Browser gespeichert hat: alle Kinder mit ihren Spielständen, alle Bilder im Mal-Atelier mit den eigenen Vorlagen aus Fotos, die Einstellungen und die Eltern-PIN. Danach startet Tolubi wie beim ersten Mal.">
        <button className="px-btn px-btn--red px-btn--md" onClick={wipeAll}>Alle Daten löschen</button>
      </Card>
    </>
  )

  const content = { kids: kidsTab, games: gamesTab, settings: settingsTab, full: fullTab, data: dataTab }[tab]
  const current = areas.find(a => a.id === tab)

  return (
    <>
      <motion.div ref={dialogRef} initial={{scale:0.97,y:16}} animate={{scale:1,y:0}}
        role="dialog" aria-modal="true" aria-label="Elternbereich" className="pa-shell" data-sideways={sideways || undefined}>

        {/* Header */}
        <div className="px-wood pa-head">
          <h2 className="px-title pa-title">Elternbereich</h2>
          <button className="px-btn px-btn--parch px-btn--icon" onClick={onClose} aria-label="Elternbereich schließen">
            <PxIcon name="close" size={20} color="var(--px-ink)" />
          </button>
        </div>

        {/* The parts, one tab each */}
        <div role="tablist" aria-label="Bereiche" aria-orientation={sideways ? 'vertical' : 'horizontal'} className="pa-tabs" onKeyDown={onTabKey}>
          {areas.map(a => (
            <button key={a.id} ref={el => { tabRefs.current[a.id] = el }}
              id={`pa-tab-${a.id}`} role="tab" aria-selected={a.id === tab} aria-controls={a.id === tab ? `pa-panel-${a.id}` : undefined}
              aria-label={a.label} tabIndex={a.id === tab ? 0 : -1} data-autofocus={a.id === tab ? true : undefined}
              className={`px-btn pa-tab ${a.id === tab ? 'px-btn--gold' : 'px-btn--parch'}`}
              onClick={() => go(a.id)}>
              <span className="pa-tab-icon" aria-hidden="true">{a.icon}</span>
              <span className="pa-tab-label" aria-hidden="true">{a.short ?? a.label}</span>
            </button>
          ))}
        </div>

        {/* only this part scrolls; the tabs stay where they are */}
        <div ref={bodyRef} className="pa-body" data-parent-scroll style={{ overflow:'auto' }}>
          {state._saveFailed && (
            <div role="alert" className="px-panel pa-card" style={{ background:'#ffe3c2' }}>
              <h3 style={H3}>⚠️ Speichern klappt nicht</h3>
              <p style={{ ...SMALL, margin:'4px 0 10px' }}>Der Browser lässt Tolubi gerade nichts speichern (Speicher voll oder gesperrt). Nach dem Schließen wäre der Fortschritt weg. Bitte eine Sicherung herunterladen.</p>
              <button className="px-btn px-btn--gold px-btn--sm" onClick={exportSave}>Sicherung herunterladen</button>
            </div>
          )}
          <div role="tabpanel" id={`pa-panel-${tab}`} aria-labelledby={`pa-tab-${tab}`} data-area={tab}>
            <h2 className="pa-visually-hidden">{current?.label}</h2>
            {content}
          </div>
        </div>
      </motion.div>

      {confirm && (
        <ConfirmDialog danger
          title={confirm.title} text={confirm.text}
          noLabel="Abbrechen" yesLabel={confirm.yesLabel}
          onNo={() => setConfirm(null)}
          onYes={() => { const c = confirm; setConfirm(null); c.onYes() }}
        />
      )}

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{y:40,opacity:0}} animate={{y:0,opacity:1}} exit={{y:40,opacity:0}}
            role="status"
            className="px-chip"
            style={{
              position:'fixed', bottom:24, left:'50%', x:'-50%',
              fontFamily:'var(--font-heading)', fontSize:17, zIndex:3100, padding:'8px 18px',
            }}>
            ✅ {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

// focus 'fullversion': opened from a locked game, the parent area opens on
// its tab "Vollversion" once the gate is passed
export default function ParentScreen({ onClose, focus = null }) {
  const [unlocked, setUnlocked] = useState(false)

  // PIN gate, then the parent area: Tab stays inside, Escape closes, and the
  // focus goes back to the ⚙️ button (a confirm on top takes the keys first)
  const gateRef  = useFocusTrap(!unlocked, { onEscape: onClose })
  // a phone held sideways: the number pad beside the question, the dialog wide and low
  const sideways = useSideways()
  const panelRef = useFocusTrap(unlocked, { onEscape: onClose })

  if (!unlocked) {
    return createPortal(
      // keyed: gate and parent area are different dialogs, not one reused
      // element (its ref would stay with the gate's focus trap)
      <div key="gate" className="px-backdrop" onClick={onClose}>
        <motion.div ref={gateRef} initial={{scale:0.85,y:20}} animate={{scale:1,y:0}}
          role="dialog" aria-modal="true" aria-label="Elternbereich öffnen"
          onClick={e => e.stopPropagation()}
          className="px-panel"
          style={{ padding: sideways ? '12px 18px' : '22px 18px', maxWidth: sideways ? 600 : 360, width:'100%', maxHeight:'94dvh', overflowY:'auto' }}>
          <Gate sideways={sideways} onUnlock={() => setUnlocked(true)} onCancel={onClose} />
        </motion.div>
      </div>,
      document.body,
    )
  }

  return createPortal(
    <div key="panel" className="px-backdrop pa-backdrop">
      <ParentArea onClose={onClose} focus={focus} dialogRef={panelRef} />
    </div>,
    document.body,
  )
}
