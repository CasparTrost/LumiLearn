import { useState, useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useApp, MAX_LEVELS, hasLevels, liveStreak, todayStr, backupData } from '../AppContext.jsx'
import { PxIcon } from '../components/PixelUI.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { useMusic } from '../components/MusicControls.jsx'
import { AGES } from './ProfileScreen.jsx'
import { ChildLumi } from '../components/ShapeFigure.jsx'
import { mastery } from '../lib/learning.js'
import { MODULES, WORLDS, moduleTitle, sortForAge } from '../modules.js'
import { LANG, tr, page, switchLanguage } from '../lib/lang.js'
import { readStore, removeStore } from '../hooks/safeStorage.js'
import { useFocusTrap } from '../hooks/useFocusTrap.js'
import LearningReport, { LearningWhy } from '../components/LearningReport.jsx'
import Gate, { useSideways } from '../components/ParentGate.jsx'
import { verifyPin, hashPin, hasOwnPin } from '../lib/pin.js'
import { albumDeleteProfile } from '../lib/album.js'
import { wipeDevice } from '../lib/deviceData.js'
import FullVersionPanel from '../components/FullVersionPanel.jsx'
import { FULL_VERSION_CONFIG } from '../lib/fullVersionConfig.js'
import { openLegal, ownPageHref } from '../components/LegalView.jsx'
import { deactivate, hasFullVersion, isFree, paywallOn, FREE_GAMES } from '../lib/fullVersion.js'
import { isNativeApp } from '../lib/platform.js'
import { playProduct } from '../lib/playBilling.js'
import { saveNative } from '../lib/nativeFiles.js'
import { maybeAskForReview } from '../lib/storeReview.js'
import { useDayStreak } from '../lib/dayStreak.js'
import { LOCAL_ONLY, useStoreCountry } from '../lib/storeRegion.js'
import '../styles/parent.css'

// The pages Impressum, Datenschutz, AGB and Lizenzen (public/*.html), next
// to the app; tapped here they open inside the app over the parent area
// (LegalView). "Vertrag widerrufen" is a page with a form the browser has to
// send (§ 356a BGB): its link opens the page itself.
const LEGAL = [
  ['impressum.html', tr('Impressum', 'Legal notice')],
  ['datenschutz.html', tr('Datenschutzerklärung', 'Privacy policy')],
  ['agb.html', tr('AGB und Kundeninformationen', 'Terms and customer information')],
  ['widerruf.html', tr('Vertrag widerrufen', 'Withdraw from contract')],
  ['lizenzen.html', tr('Lizenzen (Schriften und Programmteile)', 'Licenses (fonts and software)')],
]
const legalHref = f => (f === 'widerruf.html' ? ownPageHref(page(f)) : `${import.meta.env.BASE_URL}${page(f)}`)
// the Android app: that page is on tolubi.com and opens in the browser
const outside = f => (f === 'widerruf.html' && isNativeApp() ? { target: '_blank', rel: 'noopener noreferrer' } : {})

/**
 * The pages of the parent area. It opens on an overview (how the child is
 * doing, the full version, then a plain list with the state of every setting
 * in its row); every row leads to one short page about one thing, and the
 * arrow at the top leads back. "Vollversion" only with the paywall on
 * (nothing about buying without it). `title` may name the child.
 */
export const PAGES = [
  { id: 'report',  title: name => tr(`Lernstand von ${name}`, `${name}’s progress`) },
  { id: 'games',   title: name => tr(`Spiele von ${name}`, `${name}’s games`) },
  { id: 'profile', title: name => tr(`${name} verwalten`, `${name}’s profile`) },
  { id: 'time',    title: () => tr('Spielzeit am Tag', 'Daily playtime') },
  { id: 'sound',   title: () => tr('Musik und Stimme', 'Music and voice') },
  { id: 'full',    title: () => tr('Vollversion', 'Full version'), paywall: true },
  { id: 'language', title: () => tr('Sprache', 'Language') },
  { id: 'pin',     title: () => tr('Eltern-PIN', 'Parent PIN') },
  { id: 'data',    title: () => tr('Sicherung und Daten', 'Backup and data') },
  { id: 'why',     title: () => tr('So lernt dein Kind', 'How kids learn') },
  { id: 'legal',   title: () => tr('Rechtliches', 'Legal') },
]
export const shownPages = () => PAGES.filter(p => !p.paywall || paywallOn())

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

// ── A part of a page: a card with a title and one line of plain language ──
function Card({ title, hint, children, danger = false, id }) {
  const headId = id ? `${id}-title` : undefined
  return (
    <section className={`px-panel pa-card${danger ? ' pa-card--danger' : ''}`} aria-labelledby={headId}>
      {title && <h3 id={headId} style={H3}>{title}</h3>}
      {hint && <p style={{ ...SMALL, margin:'4px 0 0' }}>{hint}</p>}
      {children && <div style={{ marginTop: title || hint ? 12 : 0 }}>{children}</div>}
    </section>
  )
}

// A fold (native <details>): the summary is a big row
function Fold({ summary, children, className = '', summaryProps = {}, ...rest }) {
  return (
    <details className={`pa-fold ${className}`} {...rest}>
      <summary className="pa-fold-summary" {...summaryProps}>
        {summary}
        <span className="pa-chevron" aria-hidden="true">›</span>
      </summary>
      <div className="pa-fold-body">{children}</div>
    </details>
  )
}

// The overview's lists: a small heading and rows, each leading to its page
function Group({ title, children }) {
  return (
    <section className="pa-group" aria-label={title}>
      <h3 className="pa-group-title">{title}</h3>
      <div className="pa-list">{children}</div>
    </section>
  )
}
function Row({ page, icon, label, value, onOpen }) {
  return (
    <button className="pa-item" data-page={page} onClick={() => onOpen(page)}>
      <span className="pa-item-icon" aria-hidden="true">{icon}</span>
      <span className="pa-item-label">{label}</span>
      {value && <span className="pa-item-value">{value}</span>}
      <span className="pa-chevron" aria-hidden="true">›</span>
    </button>
  )
}
function Toggle({ on, className = '', ...rest }) {
  return <button className={`pa-toggle ${className}`} role="switch" aria-checked={on} {...rest}><span aria-hidden="true" /></button>
}

// ── Edit a child's profile (moved here from the children's switcher) ──────
function EditProfile({ profile, onSave, onCancel }) {
  const [name, setName]     = useState(profile.name)
  const [age, setAge]       = useState(profile.age)
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:12, marginTop:12 }}>
      <label style={{ display:'flex', flexDirection:'column', gap:4 }}>
        <span style={SMALL}>{tr('Name', 'Name')}</span>
        <input type="text" value={name} maxLength={20} onChange={e => setName(e.target.value)} style={INPUT} />
      </label>
      <div role="group" aria-label={tr('Alter', 'Age')}>
        <div style={{ ...SMALL, marginBottom:4 }}>{tr('Alter', 'Age')}</div>
        <div style={{ display:'flex', gap:8 }}>
          {AGES.map(a => (
            <button key={a} className={`px-btn ${age === a ? 'px-btn--gold' : 'px-btn--parch'}`} onClick={() => setAge(a)}
              aria-pressed={age === a} style={{ flex:1, minHeight:48, fontSize:20 }}>{a}</button>
          ))}
        </div>
      </div>
      {/* (the child's picture is its Lumi: the child chooses it in the app) */}
      <div style={{ display:'flex', gap:10 }}>
        <button className="px-btn px-btn--parch px-btn--md" onClick={onCancel} style={{ flex:1 }}>{tr('Abbrechen', 'Cancel')}</button>
        <button className="px-btn px-btn--green px-btn--md" disabled={!name.trim()} style={{ flex:1 }}
          onClick={() => name.trim() && onSave({ name: name.trim(), age })}>{tr('Speichern', 'Save')}</button>
      </div>
    </div>
  )
}

// ── Which child the overview is about ─────────────────────────────────────
function ChildPicker({ overview, viewId, onPick }) {
  if (overview.length < 2) return null
  return (
    <div role="group" aria-label={tr('Kind wählen', 'Choose a child')} className="pa-kids">
      {overview.map(o => (
        <button key={o.p.id} className="pa-kid" aria-pressed={o.p.id === viewId} onClick={() => onPick(o.p.id)}>{o.p.name}</button>
      ))}
    </div>
  )
}

function Stat({ value, label }) {
  return (
    <div className="pa-stat">
      <span className="pa-stat-value">{value}</span>
      <span className="pa-stat-label">{label}</span>
    </div>
  )
}

// ── The full version on the overview: what it opens, the price, the way
// there. The purchase itself, with everything the law wants said next to
// it, is on the page "Vollversion" (components/FullVersionPanel.jsx).
function FullVersionCard({ onOpen }) {
  // the Android app: Play's price for this country, once Play has said it
  const [price, setPrice] = useState(tr(FULL_VERSION_CONFIG.price, FULL_VERSION_CONFIG.priceEn))
  useEffect(() => {
    if (!isNativeApp()) return undefined
    let live = true
    playProduct().then(p => { if (live && p?.priceString) setPrice(p.priceString) }).catch(() => {})
    return () => { live = false }
  }, [])
  const more = MODULES.length - FREE_GAMES.length
  return (
    <section className="pa-buy" aria-labelledby="pa-buy-title" data-buy-card>
      <h3 id="pa-buy-title" className="pa-buy-title"><span aria-hidden="true">⭐</span> {tr(`Alle ${MODULES.length} Spiele freischalten`, `Unlock all ${MODULES.length} games`)}</h3>
      <p className="pa-buy-text">
        {tr(`Jetzt sind ${FREE_GAMES.length} Spiele frei. Die Vollversion öffnet die anderen ${more}, für alle Kinder auf diesem Gerät.`,
          `${FREE_GAMES.length} games are free now. The full version opens the other ${more} for every child on this device.`)}
      </p>
      <div className="pa-buy-price"><strong>{tr(`${price} einmalig`, price)}</strong> <span>{tr('inkl. MwSt., kein Abo', 'one-time purchase, no subscription')}</span></div>
      <button className="px-btn px-btn--green px-btn--md pa-buy-button" data-page="full" onClick={() => onOpen('full')}>{tr('Vollversion ansehen', 'See the full version')}</button>
    </section>
  )
}
// … and in one line on the pages about the child's games
function FullVersionLine({ onOpen }) {
  return (
    <button className="pa-buy-line" onClick={() => onOpen('full')}>
      <span aria-hidden="true">⭐</span>
      <span style={{ flex:1 }}>{tr(`${MODULES.length - FREE_GAMES.length} weitere Spiele mit der Vollversion`, `${MODULES.length - FREE_GAMES.length} more games with the full version`)}</span>
      <span className="pa-chevron" aria-hidden="true">›</span>
    </button>
  )
}

let openAreas = 0   // React's StrictMode mounts twice

/**
 * The parent area once the gate is passed: the overview and its pages.
 * Exported for the tests (tests/unit/parentArea.test.js), which render it
 * on its own, page by page; ParentScreen puts it over the app.
 */
export function ParentArea({ onClose, focus = null, initialPage = null, dialogRef = null }) {
  const { state, dispatch } = useApp()
  const music = useMusic()
  const profiles = Object.values(state.profiles ?? {})
  const [viewId, setViewId] = useState(state.activeProfileId ?? profiles[0]?.id)
  const view = state.profiles?.[viewId] ?? profiles[0]
  const progress = view?.progress ?? {}
  const pinIsDefault = !hasOwnPin(state.settings)
  // Android app: Google Play's rating dialog, a moment after a parent opened
  // this area, for a family that has played on three days (lib/storeReview.js).
  // Not when the area was opened to buy the full version.
  useEffect(() => {
    if (focus === 'fullversion') return undefined
    const t = setTimeout(() => { maybeAskForReview(Object.values(state.profiles ?? {})) }, 1500)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pages = shownPages()
  // null: the overview
  const [page, setPage] = useState(() => {
    const want = initialPage ?? (focus === 'fullversion' ? 'full' : null)
    return pages.some(p => p.id === want) ? want : null
  })
  const [toast, setToast] = useState(null)
  const [confirm, setConfirm] = useState(null)   // { title, text, yesLabel, onYes }
  // ErrorBoundary.jsx has always written crashes here for "parent panel
  // debugging" per its own comment — nothing ever read it back until now.
  const [errorLog, setErrorLog] = useState(() => {
    try { return JSON.parse(readStore('lumilearn_errors', '[]')) } catch { return [] }
  })
  // PIN change state
  const [pinCurrent, setPinCurrent] = useState('')
  const [pinNew, setPinNew] = useState('')
  const [pinRepeat, setPinRepeat] = useState('')
  const [pinError, setPinError] = useState('')
  const fileRef = useRef(null)
  const bodyRef = useRef(null)
  const titleRef = useRef(null)
  const homeScroll = useRef(0)
  const cameFrom = useRef(undefined)   // undefined: just opened, nothing to focus

  const toastTimer = useRef(null)
  const showToast = (msg) => { setToast(msg); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(null), 2400) }
  useEffect(() => () => clearTimeout(toastTimer.current), [])

  // a page starts at its top; back on the overview everything is where it was
  const open = id => {
    if (!page) homeScroll.current = bodyRef.current?.scrollTop ?? 0
    cameFrom.current = null
    setPage(id)
  }
  const back = () => { cameFrom.current = page; setPage(null) }
  useEffect(() => {
    if (cameFrom.current === undefined) return
    if (bodyRef.current) bodyRef.current.scrollTop = page ? 0 : homeScroll.current
    // the keyboard follows: to the page's title, and back to the row it came from
    const row = !page && bodyRef.current?.querySelector(`[data-page="${cameFrom.current}"]`)
    ;(row || titleRef.current)?.focus({ preventScroll: true })
  }, [page])

  // Android's back button (and a browser's): from a page to the overview,
  // from the overview out of the area, never out of the app. One history
  // entry while the area is open (as in components/LegalView.jsx).
  const onPopRef = useRef(null)
  onPopRef.current = () => {
    if (window.history.state?.parents) return   // a legal page over the area was closed
    if (page) { window.history.pushState({ ...(window.history.state ?? {}), parents: true }, ''); back() }
    else onClose()
  }
  useEffect(() => {
    openAreas++
    if (!window.history.state?.parents) window.history.pushState({ ...(window.history.state ?? {}), parents: true }, '')
    const onPop = () => onPopRef.current()
    window.addEventListener('popstate', onPop)
    return () => {
      openAreas--
      window.removeEventListener('popstate', onPop)
      setTimeout(() => { if (!openAreas && window.history.state?.parents) window.history.back() }, 0)
    }
  }, [])

  const name = view?.name ?? tr('Kind', 'Child')

  // Resetting a game took one tap on a red button next to the level select.
  const resetModule = (id) => setConfirm({
    title: tr(`${moduleTitle(id)} zurücksetzen?`, `Reset ${moduleTitle(id)}?`),
    text: tr(`Alle Sterne und Level von ${name} in diesem Spiel werden gelöscht. Tolubis Sachen im Kleiderschrank und Tolubis Figuren bleiben.`,
      `All of ${name}’s stars and levels in this game will be deleted. The things in Tolubi’s closet and Tolubi’s characters stay.`),
    yesLabel: tr('Zurücksetzen', 'Reset'),
    onYes: () => { dispatch({ type: 'RESET_MODULE', payload: { id, profileId: view.id } }); showToast(tr(`${moduleTitle(id)} zurückgesetzt`, `${moduleTitle(id)} has been reset`)) },
  })

  // Switched-off games disappear from the child's home screen and missions
  const hiddenGames = view?.hiddenGames ?? []
  const hiddenCount = MODULES.filter(m => hiddenGames.includes(m.id)).length
  const shownCount = MODULES.length - hiddenCount
  const full = hasFullVersion(state.fullVersion)
  const streakShown = useDayStreak()
  // the USA: nothing is sent to us, so there is no code and no form to send (lib/storeRegion.js)
  const native = isNativeApp()
  const usa = LOCAL_ONLY.has(useStoreCountry()) && native
  const setGameShown = (id, shown) => {
    dispatch({ type: 'SET_GAME_HIDDEN', payload: { id, hidden: !shown, profileId: view.id } })
    showToast(shown ? tr(`${moduleTitle(id)} wird wieder gezeigt`, `${moduleTitle(id)} is shown again`)
      : tr(`${moduleTitle(id)} ausgeblendet`, `${moduleTitle(id)} is hidden`))
  }

  const setModuleLevel = (id, level) => {
    dispatch({ type: 'SET_MODULE_LEVEL', payload: { id, level, profileId: view.id } })
    showToast(tr(`${moduleTitle(id)}: Start bei Level ${level}`, `${moduleTitle(id)} starts at level ${level}`))
  }

  // A child's pictures in the Mal-Atelier (the wall and the own pages made
  // from photos) go with it: they live in IndexedDB, not in the save
  const deletePictures = id => albumDeleteProfile(id).catch(() => showToast(tr('Die Bilder im Mal-Atelier konnten nicht gelöscht werden', 'The pictures in Art Studio could not be deleted')))

  const deleteProfile = (p) => setConfirm({
    title: tr(`${p.name} löschen?`, `Delete ${p.name}’s profile?`),
    text: tr(`Das Profil und alle Spielstände, Sterne und Sticker von ${p.name} werden gelöscht, dazu alle Bilder von ${p.name} im Mal-Atelier: die gemalten Bilder an der Wand und die eigenen Vorlagen aus Fotos. Das lässt sich nicht rückgängig machen.`,
      `The profile and all of ${p.name}’s progress, stars, and stickers will be deleted, along with all of ${p.name}’s pictures in Art Studio: the paintings on the wall and the coloring pages made from photos. This cannot be undone.`),
    yesLabel: tr('Löschen', 'Delete'),
    onYes: () => {
      deletePictures(p.id)
      dispatch({ type: 'DELETE_PROFILE', payload: p.id })
      showToast(tr(`${p.name} gelöscht`, `${p.name}’s profile has been deleted`))
      if (p.id === viewId) { setViewId(profiles.find(x => x.id !== p.id)?.id); back() }
      if (profiles.length <= 1) onClose()
    },
  })

  const resetProfile = () => setConfirm({
    title: tr(`${name} komplett zurücksetzen?`, `Reset everything for ${name}?`),
    text: tr(`Alle Spielstände, Sterne, die Serie, die Sticker, Tolubis Sachen im Kleiderschrank, Tolubis Figuren und alle Bilder im Mal-Atelier (die Wand und die eigenen Vorlagen aus Fotos) von ${name} werden gelöscht; danach sucht sich ${name} Tolubi neu aus. Andere Kinder sind nicht betroffen.`,
      `All of ${name}’s progress, stars, streak, stickers, the things in Tolubi’s closet, Tolubi’s characters, and all pictures in Art Studio (the wall and the coloring pages made from photos) will be deleted. After that, ${name} chooses a Tolubi again. Other children are not affected.`),
    yesLabel: tr('Zurücksetzen', 'Reset'),
    onYes: () => { deletePictures(view.id); dispatch({ type: 'RESET_PROFILE', payload: view.id }); showToast(tr(`${name} zurückgesetzt`, `${name}’s profile has been reset`)) },
  })

  // Everything of the family in this browser, then the app starts anew
  // (the welcome screen). The offline copy of the app stays: it holds no
  // data of the children (lib/deviceData.js).
  const hasPurchase = paywallOn() && !!state.fullVersion?.key
  const wipeAll = () => setConfirm({
    title: tr('Alle Daten auf diesem Gerät löschen?', 'Delete all data on this device?'),
    text: tr(`Gelöscht werden alle Kinder (${profiles.length}) mit ihren Spielständen, Sternen und Stickern, alle Bilder im Mal-Atelier mit den eigenen Vorlagen aus Fotos, die Einstellungen, die Eltern-PIN und das Fehler-Log${!hasPurchase ? '' : state.fullVersion.local ? ', dazu die Freischaltung der Vollversion auf diesem Gerät (der Kauf bleibt bei Google Play)' : ', dazu der Code der Vollversion auf diesem Gerät (er lässt sich mit der Kauf-E-Mail wieder eingeben)'}. Danach startet Tolubi wie beim ersten Mal. Das lässt sich nicht rückgängig machen; eine Sicherung vorher bewahrt die Spielstände auf.`,
      `This deletes all children (${profiles.length}) with their progress, stars, and stickers, all pictures in Art Studio including the coloring pages made from photos, the settings, the parent PIN, and the error log${!hasPurchase ? '' : state.fullVersion.local ? ', plus the full version on this device (Google Play keeps your purchase)' : ', plus the code for the full version on this device (you can enter the code from your purchase again)'}. Tolubi then starts like the very first time. This cannot be undone. A backup made beforehand keeps the progress.`),
    yesLabel: tr('Alles löschen', 'Delete everything'),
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
    if (!pinIsDefault && !(await verifyPin(state.settings, pinCurrent).catch(() => false))) { setPinError(tr('Die aktuelle PIN stimmt nicht', 'The current PIN is not right')); return }
    if (!/^\d{4}$/.test(pinNew)) { setPinError(tr('Die PIN muss 4 Ziffern haben', 'The PIN needs 4 digits')); return }
    if (pinNew !== pinRepeat) { setPinError(tr('Die beiden PINs sind nicht gleich', 'The two PINs are not the same')); return }
    const hash = await hashPin(pinNew).catch(() => null)
    if (!hash) { setPinError(tr('Die PIN konnte nicht gespeichert werden', 'The PIN could not be saved')); return }
    dispatch({ type: 'SET_PARENT_PIN', payload: hash })
    setPinCurrent(''); setPinNew(''); setPinRepeat('')
    showToast(tr('PIN gespeichert', 'PIN saved'))
    back()
  }

  // Backup: the progress lives only in this browser. Without the PIN
  // (a file that is mailed around should not carry it) and without the
  // Mal-Atelier's pictures (IndexedDB).
  const exportSave = async () => {
    const blob = new Blob([JSON.stringify(backupData(state), null, 1)], { type: 'application/json' })
    // the Android app has no downloads: Android's "save as" screen (lib/nativeFiles.js)
    const native = await saveNative(blob, tr(`tolubi-sicherung-${todayStr()}.json`, `tolubi-backup-${todayStr()}.json`), 'application/json').catch(() => null)
    if (native) { if (native === 'saved') showToast(tr('Sicherung gespeichert', 'Backup saved')); return }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = tr(`tolubi-sicherung-${todayStr()}.json`, `tolubi-backup-${todayStr()}.json`)
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const importSave = (file) => {
    if (!file) return
    file.text().then(txt => {
      let data
      try { data = JSON.parse(txt) } catch { showToast(tr('Die Datei ist keine Tolubi-Sicherung', 'This file is not a Tolubi backup')); return }
      if (!data?.profiles) { showToast(tr('Die Datei ist keine Tolubi-Sicherung', 'This file is not a Tolubi backup')); return }
      setConfirm({
        title: tr('Sicherung laden?', 'Load backup?'),
        text: tr('Der jetzige Spielstand aller Kinder wird durch die Sicherung ersetzt. Die Eltern-PIN dieses Geräts bleibt.',
          'The backup replaces the current progress of all children. This device’s parent PIN stays.'),
        yesLabel: tr('Laden', 'Load'),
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
      today: minutes(p.playLog?.[todayStr()]?.ms), gamesToday: p.playLog?.[todayStr()]?.games ?? 0,
      week: minutes(weekMs(p)),
      last: last ? `${localDate(last) === todayStr() ? tr('heute', 'today') : last.toLocaleDateString(tr('de-DE', 'en-US'))}, ${moduleTitle(p.lastPlayed.moduleId)}` : tr('noch nicht gespielt', 'not yet'),
      streak: liveStreak(p.streak),
    }
  }), [state.profiles]) // eslint-disable-line react-hooks/exhaustive-deps
  const o = overview.find(x => x.p.id === view?.id)
  const noChild = <Card title={tr('Noch kein Kind', 'No child yet')} hint={tr('Ein Kind legst du auf dem Startbildschirm an.', 'You can add a child on the start screen.')} />

  const limit = state.settings?.dailyLimitMin ?? 0
  const playedCount = MODULES.filter(m => mastery(progress[m.id]) > 0).length
  // the full version is offered where it is sold and not bought yet
  const offer = paywallOn() && !full

  // ── The overview ────────────────────────────────────────────────────────
  const home = (
    <div className="pa-home">
      <div>
        {!view || !o ? noChild : (
          <>
            <ChildPicker overview={overview} viewId={view.id} onPick={setViewId} />
            <section className="px-panel pa-card" aria-label={tr(`So geht es ${o.p.name}`, `How ${o.p.name} is doing`)}>
              <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                <ChildLumi profile={o.p} size={56} />
                <div style={{ flex:1, minWidth:0 }}>
                  <h3 style={{ ...H3, fontSize:21, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', display:'block' }}>
                    {o.p.name}{o.p.age ? tr(`, ${o.p.age} Jahre`, `, age ${o.p.age}`) : ''}
                  </h3>
                  <div style={SMALL}>{tr('Zuletzt:', 'Last played:')} {o.last}</div>
                </div>
              </div>
              <div className="pa-stats">
                <Stat value={tr(`${o.today} Min.`, `${o.today} min`)} label={tr('heute', 'today')} />
                <Stat value={tr(`${o.week} Min.`, `${o.week} min`)} label={tr('letzte 7 Tage', 'last 7 days')} />
                {streakShown && <Stat value={o.streak ? `${o.streak} ${o.streak === 1 ? tr('Tag', 'day') : tr('Tage', 'days')}` : '–'}
                  label={o.streak ? tr('in Folge', 'in a row') : tr('keine Serie', 'no streak')} />}
              </div>
              {o.struggling.length > 0 && (
                <div className="pa-note">
                  {tr('Fällt gerade schwer:', 'Hard right now:')} <strong>{o.struggling.join(', ')}</strong>{tr('. Gemeinsam spielen hilft.', '. Playing together helps.')}
                </div>
              )}
            </section>
          </>
        )}
        {offer && <FullVersionCard onOpen={open} />}
      </div>
      <div>
        {view && (
          <Group title={tr(`Für ${name}`, `For ${name}`)}>
            <Row page="report" icon="🏆" label={tr('Lernstand', 'Progress')} value={tr(`${playedCount} von ${MODULES.length} gespielt`, `${playedCount} of ${MODULES.length} played`)} onOpen={open} />
            <Row page="games" icon="🎮" label={tr('Spiele auswählen', 'Choose games')} value={hiddenCount ? tr(`${hiddenCount} ausgeblendet`, `${hiddenCount} hidden`) : tr('alle an', 'all on')} onOpen={open} />
            <Row page="profile" icon="✏️" label={tr('Name und Alter', 'Name and age')} onOpen={open} />
          </Group>
        )}
        <Group title={tr('Für alle Kinder', 'For all children')}>
          <Row page="time" icon="⏱️" label={tr('Spielzeit am Tag', 'Daily playtime')} value={limit ? tr(`${limit} Min.`, `${limit} min`) : tr('ohne Grenze', 'no limit')} onOpen={open} />
          <Row page="sound" icon="🔊" label={tr('Musik und Stimme', 'Music and voice')} value={music.enabled ? '' : tr('Musik aus', 'music off')} onOpen={open} />
          {paywallOn() && full && <Row page="full" icon="⭐" label={tr('Vollversion', 'Full version')} value={tr('aktiv', 'active')} onOpen={open} />}
        </Group>
        <Group title={tr('Gerät und Hilfe', 'Device and help')}>
          <Row page="language" icon="🗣️" label={tr('Sprache', 'Language')} value={tr('Deutsch', 'English')} onOpen={open} />
          <Row page="pin" icon="🔑" label={tr('Eltern-PIN', 'Parent PIN')} value={pinIsDefault ? tr('nicht festgelegt', 'not set') : tr('festgelegt', 'set')} onOpen={open} />
          <Row page="data" icon="💾" label={tr('Sicherung und Daten', 'Backup and data')} onOpen={open} />
          <Row page="why" icon="💡" label={tr('So lernt dein Kind mit Tolubi', 'How your child learns')} onOpen={open} />
          <Row page="legal" icon="⚖️" label={tr('Rechtliches', 'Legal')} onOpen={open} />
        </Group>
      </div>
    </div>
  )

  // ── For the chosen child ────────────────────────────────────────────────
  const reportPage = () => !view || !o ? noChild : (
    <>
      <LearningReport profile={view} stars={o.stars} mastered={o.mastered} />
      {offer && <FullVersionLine onOpen={open} />}
    </>
  )

  const profilePage = () => !view ? noChild : (
    <>
      <Card>
        <EditProfile key={view.id} profile={view} onCancel={back}
          onSave={data => { dispatch({ type: 'UPDATE_PROFILE', payload: { id: view.id, ...data } }); showToast(tr('Gespeichert', 'Saved')); back() }} />
      </Card>
      {/* Full reset — scoped to one child. RESET_ALL used to be
          dispatched here, which wipes every profile in the whole family. */}
      <div className="pa-danger-zone" role="group" aria-label={tr(`${name} zurücksetzen oder löschen`, `Reset or delete ${name}’s profile`)}>
        <div className="pa-danger-row">
          <div style={{ flex:'1 1 200px' }}>
            <div style={{ ...INK, fontWeight:800 }}>{tr(`${name} zurücksetzen`, `Reset ${name}’s profile`)}</div>
            <div style={SMALL}>{tr(`Fängt bei null an: Spielstände, Sterne, Sticker und Bilder von ${name} sind weg. Andere Kinder bleiben.`,
              `Starts from zero: ${name}’s progress, stars, stickers, and pictures will be gone. Other children are not affected.`)}</div>
          </div>
          <button className="px-btn px-btn--red px-btn--sm" onClick={resetProfile}>{tr(`${name} zurücksetzen`, `Reset ${name}’s profile`)}</button>
        </div>
        <div className="pa-danger-row">
          <div style={{ flex:'1 1 200px' }}>
            <div style={{ ...INK, fontWeight:800 }}>{tr(`${name} löschen`, `Delete ${name}’s profile`)}</div>
            <div style={SMALL}>{tr('Das Profil verschwindet ganz, mit allen Bildern im Mal-Atelier.', 'The whole profile will be gone, with all pictures in Art Studio.')}</div>
          </div>
          <button className="px-btn px-btn--red px-btn--sm" onClick={() => deleteProfile(view)}>🗑️ {tr(`${name} löschen`, `Delete ${name}’s profile`)}</button>
        </div>
      </div>
    </>
  )

  // on/off per game, by world; start level and reset behind the game's name
  const gamesPage = () => !view ? noChild : (
    <>
      <p className="pa-intro">
        {tr(`Ausgeschaltete Spiele sieht ${name} nicht, die Sterne bleiben erhalten. Tippe auf den Namen eines Spiels, um das Startlevel zu ändern.`,
          `${name} does not see games that are switched off. Their stars are kept. Tap the name of a game to change its start level.`)}
      </p>
      <p className="pa-intro" aria-live="polite"><strong>{tr(`${shownCount} von ${MODULES.length} Spielen an`, `${shownCount} of ${MODULES.length} games on`)}</strong></p>
      <div className="pa-list">
        {/* in the worlds and the order of the child's home screen */}
        {WORLDS.map(w => {
          const mods = sortForAge(MODULES.filter(m => m.world === w.id), view)
          const on = mods.filter(m => !hiddenGames.includes(m.id)).length
          return (
            <Fold key={w.id} className="pa-world" data-world={w.id}
              summary={<>
                <span className="pa-item-icon" aria-hidden="true">{w.emoji}</span>
                <span className="pa-item-label">{w.label}</span>
                <span className="pa-item-value">{tr(`${on} von ${mods.length} an`, `${on} of ${mods.length} on`)}</span>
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
                      <Fold className="pa-game-more"
                        summaryProps={{ 'data-game-details': id, 'aria-label': tr(`${title}: ${hasLevels(id) ? 'Level und ' : ''}Zurücksetzen`,
                          `${title}: ${hasLevels(id) ? 'level and reset' : 'reset'}`) }}
                        summary={
                          <span style={{ flex:1, minWidth:0 }}>
                            <span className="pa-game-title">{title}{prog?.completed && hasLevels(id) ? ' 🏆' : ''}</span>
                            <span className="pa-game-sub">
                              {needsFull ? tr('Mit der Vollversion', 'With the full version')
                                : hasLevels(id) ? tr(`Level ${curLv} von ${maxLv} · ${stars} ⭐`, `Level ${curLv} of ${maxLv} · ${stars} ⭐`) : tr('ohne Level', 'no levels')}
                            </span>
                          </span>
                        }>
                        {hasLevels(id) && (
                          <label className="pa-level">
                            <span style={INK}>{tr('Startet bei Level', 'Starts at level')}</span>
                            {/* numbers only: "Level 1" options squeezed the game's name */}
                            <select value={curLv} aria-label={tr(`${title}: Start-Level`, `${title}: start level`)}
                              onChange={e => setModuleLevel(id, parseInt(e.target.value, 10))} style={{ ...INPUT, width:76 }}>
                              {Array.from({length: maxLv}, (_,i) => i+1).map(l => (
                                <option key={l} value={l}>{l}</option>
                              ))}
                            </select>
                            <span style={{ ...SMALL, flexBasis:'100%' }}>{tr('Sterne bleiben dabei erhalten.', 'Stars are kept.')}</span>
                          </label>
                        )}
                        <button className="px-btn px-btn--parch px-btn--sm" onClick={() => resetModule(id)} aria-label={tr(`${title} zurücksetzen`, `Reset ${title}`)}>
                          🔄 {tr('Spiel zurücksetzen', 'Reset game')}
                        </button>
                      </Fold>
                      <Toggle on={shown} aria-label={tr(`${title} anzeigen`, `Show ${title}`)}
                        disabled={last} title={last ? (lastFree ? tr('Ein freies Spiel bleibt immer an', 'One free game always stays on') : tr('Ein Spiel bleibt immer an', 'One game always stays on')) : undefined}
                        onClick={() => setGameShown(id, !shown)} />
                    </li>
                  )
                })}
              </ul>
            </Fold>
          )
        })}
      </div>
      {offer && <FullVersionLine onOpen={open} />}
    </>
  )

  // ── For every child on this device ──────────────────────────────────────
  const timePage = () => (
    <>
      <p className="pa-intro">{tr('Wie lange darf jedes Kind am Tag spielen?', 'How long may each child play per day?')}</p>
      <div role="radiogroup" aria-label={tr('Spielzeit am Tag', 'Daily playtime')} className="pa-chips">
        {[0, 15, 20, 30, 45, 60, 90].map(m => (
          <button key={m} role="radio" aria-checked={limit === m} className="pa-chip"
            onClick={() => dispatch({ type: 'SET_SETTING', payload: { dailyLimitMin: m } })}>
            {m ? tr(`${m} Min.`, `${m} min`) : tr('ohne Grenze', 'no limit')}
          </button>
        ))}
      </div>
      <p className="pa-intro">{tr('Ist die Zeit um, sagt Tolubi „Für heute ist Schluss“. Eine laufende Runde wird nicht unterbrochen.',
        'When the time is up, Tolubi says, “Playtime is over for today.” A round that has started is not interrupted.')}</p>
    </>
  )

  const soundPage = () => (
    <>
      <Card>
        <div className="pa-row">
          <span className="pa-row-label">{tr('Musik', 'Music')}</span>
          <Toggle on={music.enabled} aria-label={tr('Musik', 'Music')} onClick={() => music.setEnabled(!music.enabled)} />
        </div>
        <input type="range" min={0} max={0.5} step={0.01} value={music.volume} aria-label={tr('Lautstärke der Musik', 'Music volume')}
          onChange={e => music.setVolume(parseFloat(e.target.value))} className="pa-range" />
        <div className="pa-row" style={{ marginTop:10 }}><span className="pa-row-label">{tr('Tolubis Stimme', 'Tolubi’s voice')}</span></div>
        <input type="range" min={0.2} max={1} step={0.05} value={state.settings?.voiceVolume ?? 1} aria-label={tr('Lautstärke von Tolubis Stimme', 'Volume of Tolubi’s voice')}
          onChange={e => dispatch({ type: 'SET_SETTING', payload: { voiceVolume: parseFloat(e.target.value) } })} className="pa-range" />
      </Card>
    </>
  )

  const languagePage = () => (
    <>
      <p className="pa-intro">{tr('In welcher Sprache soll Tolubi sprechen und schreiben?', 'Which language should Tolubi speak and write?')}</p>
      <div role="radiogroup" aria-label={tr('Sprache', 'Language')} className="pa-chips" style={{ gridTemplateColumns:'1fr 1fr' }}>
        {/* i18n-ok: each language by its own name */}
        {[['de', 'Deutsch'], ['en', 'English']].map(([id, label]) => (
          <button key={id} role="radio" aria-checked={LANG === id} lang={id} data-lang={id} className="pa-chip" style={{ gridColumn:'auto' }} onClick={() => switchLanguage(id)}>{label}</button>
        ))}
      </div>
      <p className="pa-intro">{tr('Tolubi startet dann neu. Alle Sterne bleiben.', 'Tolubi then starts again. All stars are kept.')}</p>
    </>
  )

  // what it holds, the price, buying, the code (only with the paywall on)
  const fullPage = () => (
    <>
      <FullVersionPanel onToast={showToast} onConfirm={setConfirm} />
      <p className="pa-intro">
        {!usa && <>{native ? tr('Einen Kauf auf unserer Website widerrufen:', 'To withdraw from a purchase on our website:') : tr('Einen Kauf widerrufen:', 'To withdraw from a purchase on our website:')} <a href={legalHref('widerruf.html')} {...outside('widerruf.html')} style={{ color:'var(--px-ink)', fontWeight:800 }}>{tr('Vertrag widerrufen', 'Withdraw from contract')}</a>.{' '}</>}
        {tr('Alle Rechtstexte stehen unter', 'You will find all legal texts under')} <button className="pa-link" onClick={() => open('legal')}>{tr('Rechtliches', 'Legal')}</button>.
      </p>
    </>
  )

  // ── The device ──────────────────────────────────────────────────────────
  const pinPage = () => (
    <Card id="pa-pin" title={tr(`Eltern-PIN ${pinIsDefault ? 'festlegen' : 'ändern'}`, pinIsDefault ? 'Set a parent PIN' : 'Change the parent PIN')}
      hint={pinIsDefault
        ? tr('Noch keine eigene PIN: der Elternbereich fragt eine Rechenaufgabe. Mit einer PIN kommen nur Erwachsene hinein.',
          'No PIN of your own yet: the parent area asks a math question. With a PIN, only adults get in.')
        : tr('Die PIN schützt den Elternbereich.', 'The PIN protects the parent area.')}>
      <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
        {[
          ...(pinIsDefault ? [] : [{ label:tr('Aktuelle PIN', 'Current PIN'), value:pinCurrent, setter:setPinCurrent }]),
          { label:tr('Neue PIN (4 Ziffern)', 'New PIN (4 digits)'), value:pinNew, setter:setPinNew },
          { label:tr('Neue PIN wiederholen', 'Repeat new PIN'), value:pinRepeat, setter:setPinRepeat },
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
          {tr('PIN speichern', 'Save PIN')}
        </button>
      </div>
    </Card>
  )

  // backup, error log, and at the very end deleting everything
  const dataPage = () => (
    <>
      <Card id="pa-backup" title={tr('Sicherung', 'Backup')}
        hint={tr('Der Fortschritt liegt nur auf diesem Gerät. Eine Sicherung bewahrt ihn auf, etwa für ein neues Gerät.',
          'The progress is saved only on this device. A backup keeps it safe, for example for a new device.')}>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
          <button className="px-btn px-btn--parch px-btn--md" onClick={exportSave}>{tr('Sicherung herunterladen', 'Download backup')}</button>
          <button className="px-btn px-btn--parch px-btn--md" onClick={() => fileRef.current?.click()}>{tr('Sicherung laden', 'Load backup')}</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden
            onChange={e => { importSave(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        <p style={{ ...SMALL, margin:'10px 0 0' }}>{tr(
          `Sie enthält die Kinder und ihre Spielstände, nicht die Bilder im Mal-Atelier${paywallOn() ? ', nicht die Eltern-PIN und nicht den Code der Vollversion' : ' und nicht die Eltern-PIN'}.`,
          `It contains the children and their progress, but not ${paywallOn() ? 'the pictures in Art Studio, the parent PIN, or the code for the full version' : 'the pictures in Art Studio or the parent PIN'}.`)}</p>
      </Card>

      {/* collected by ErrorBoundary.jsx whenever a game crashes */}
      <div className="pa-list" style={{ marginBottom:14 }}>
        <Fold className="pa-world" data-error-log
          summary={<>
            <span className="pa-item-label">{tr('Fehler-Log', 'Error log')}</span>
            <span className="pa-item-value">{errorLog.length ? `${errorLog.length} ${errorLog.length === 1 ? tr('Eintrag', 'entry') : tr('Einträge', 'entries')}` : tr('leer', 'empty')}</span>
          </>}>
          <p style={{ ...SMALL, margin:'0 0 10px' }}>{tr('Stürzt ein Spiel ab, steht es hier. Hilfreich, wenn du uns einen Fehler meldest.',
            'If a game crashes, it is listed here. That helps when you report a problem to us.')}</p>
          {errorLog.length === 0 ? (
            <div style={SMALL}>{tr('Keine Fehler aufgezeichnet.', 'No errors recorded.')}</div>
          ) : (
            <>
              <div style={{ display:'flex', flexDirection:'column', gap:8, maxHeight:280, overflowY:'auto' }}>
                {errorLog.map((e, i) => (
                  <div key={i} style={{ border:'2px solid var(--px-parch-dark)', borderRadius:8, padding:'8px 10px', background:'var(--px-parch-light)' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', gap:8, fontFamily:'var(--font-heading)', fontSize:14, color:'var(--px-ink)', fontWeight:700 }}>
                      <span>{e.module === 'app' ? tr('Außerhalb eines Spiels', 'Outside a game') : moduleTitle(e.module) ?? tr('Unbekannt', 'Unknown')}</span>
                      <span style={{ ...SMALL, fontSize:13 }}>{e.ts ? new Date(e.ts).toLocaleString(tr('de-DE', 'en-US')) : ''}</span>
                    </div>
                    <div style={{ ...SMALL, fontSize:14, wordBreak:'break-word' }}>{e.message || tr('Unbekannter Fehler', 'Unknown error')}</div>
                  </div>
                ))}
              </div>
              <button className="px-btn px-btn--parch px-btn--sm" style={{ marginTop:10 }}
                onClick={() => { removeStore('lumilearn_errors'); setErrorLog([]); showToast(tr('Fehler-Log geleert', 'Error log cleared')) }}>
                🗑️ {tr('Log leeren', 'Clear log')}
              </button>
            </>
          )}
        </Fold>
      </div>

      {/* Everything on this device: set apart, at the very end */}
      <Card id="pa-wipe" danger title={tr('Alle Daten auf diesem Gerät löschen', 'Delete all data on this device')}
        hint={tr('Alle Kinder mit ihren Spielständen, alle Bilder im Mal-Atelier mit den eigenen Vorlagen aus Fotos, die Einstellungen und die Eltern-PIN. Danach startet Tolubi wie beim ersten Mal.',
          'All children with their progress, all pictures in Art Studio including the coloring pages made from photos, the settings, and the parent PIN. Tolubi then starts like the very first time.')}>
        <button className="px-btn px-btn--red px-btn--md" onClick={wipeAll}>{tr('Alle Daten löschen', 'Delete all data')}</button>
      </Card>
    </>
  )

  // plain pages next to the app (no other server)
  const legalPage = () => (
    <>
      <nav aria-label={tr('Rechtliches', 'Legal')} className="pa-list" style={{ marginBottom:14 }}>
        {LEGAL.filter(([file]) => !usa || file !== 'widerruf.html').map(([file, label]) => (
          <a key={file} href={legalHref(file)} {...outside(file)} onClick={openLegal} className="pa-item">{label}</a>
        ))}
      </nav>
      <Card>
        {/* (the English app sells nothing on the web, components/FullVersionPanel.jsx) */}
        <div style={{ ...SMALL, marginBottom:10 }}>
          {usa
            ? tr('Tolubi speichert alles nur auf diesem Gerät und schickt nichts an uns: kein Konto, keine Werbung, kein Tracking. Gekauft wird über Google Play; geprüft wird der Kauf nur mit Google Play auf diesem Gerät.',
              'Tolubi saves everything on this device only and sends nothing to us: no account, no ads, no tracking. You buy through Google Play, and the purchase is checked with Google Play on this device only.')
            : paywallOn()
            ? tr('Tolubi speichert alles nur auf diesem Gerät: kein Konto, keine Werbung, kein Tracking. Nur der Code der Vollversion wird beim Freischalten und danach etwa einmal im Monat bei unserem Lizenzserver geprüft. ' +
              (native ? 'Gekauft und bezahlt wird über Google Play.' : 'Gekauft wird beim Anbieter von Tolubi (siehe Impressum), bezahlt über Stripe.'),
              'Tolubi saves everything on this device only: no account, no ads, no tracking. Only a code for the full version is checked with our license server, when you enter it and then about once a month.')
            : tr('Tolubi speichert alles nur auf diesem Gerät und schickt nichts an andere Server: kein Konto, keine Werbung, kein Tracking.',
              'Tolubi saves everything on this device only and sends nothing to other servers: no account, no ads, no tracking.')}
        </div>
        {usa ? (
          <div style={{ ...SMALL, marginBottom:10 }}>
            {tr('Für Käufe und Erstattungen gelten die Bedingungen von Google Play.', 'Google Play’s terms apply to purchases and refunds.')}
          </div>
        ) : paywallOn() && (
          <div style={{ ...SMALL, marginBottom:10 }}>
            {tr('Für den Kauf gelten die AGB und Kundeninformationen mit der Widerrufsbelehrung. Unter „Vertrag widerrufen“ lässt sich ein Kauf online widerrufen; das Formular dort schickt Name, Angaben zum Vertrag und E-Mail-Adresse an unseren Server.',
              'If you bought a code on our website, the terms and customer information apply. They also explain your right of withdrawal. Under “Withdraw from contract” you can withdraw from that purchase online. The form there sends your name, the details of the contract, and your email address to our server. For a purchase in the Android app, Google Play handles refunds.')}
          </div>
        )}
      </Card>
    </>
  )

  const current = pages.find(p => p.id === page)
  const content = {
    report: reportPage, games: gamesPage, profile: profilePage, time: timePage, sound: soundPage, language: languagePage,
    full: fullPage, pin: pinPage, data: dataPage, why: () => <LearningWhy />, legal: legalPage,
  }[current?.id]?.() ?? home
  const title = current ? current.title(name) : tr('Elternbereich', 'Parent area')

  return (
    <>
      <motion.div ref={dialogRef} initial={{scale:0.97,y:16}} animate={{scale:1,y:0}}
        role="dialog" aria-modal="true" aria-label={tr('Elternbereich', 'Parent area')} className="pa-shell">

        {/* the title of the page, back to the overview, close */}
        <div className="pa-head">
          {current && (
            <button className="pa-head-btn" onClick={back} aria-label={tr('Zurück zur Übersicht', 'Back to the overview')}><span className="pa-back" aria-hidden="true">›</span></button>
          )}
          <h2 ref={titleRef} tabIndex={-1} data-autofocus className="pa-title">{title}</h2>
          <button className="pa-head-btn" onClick={onClose} aria-label={tr('Elternbereich schließen', 'Close the parent area')}>
            <PxIcon name="close" size={20} color="var(--px-ink)" />
          </button>
        </div>

        {/* only this part scrolls */}
        <div ref={bodyRef} className="pa-body" data-parent-scroll data-area={current?.id ?? 'home'} style={{ overflow:'auto' }}>
          {state._saveFailed && (
            <div role="alert" className="px-panel pa-card" style={{ background:'#ffe3c2' }}>
              <h3 style={H3}>⚠️ {tr('Speichern klappt nicht', 'Saving is not working')}</h3>
              <p style={{ ...SMALL, margin:'4px 0 10px' }}>{tr('Tolubi kann gerade nichts speichern (Speicher voll oder gesperrt). Nach dem Schließen wäre der Fortschritt weg. Bitte eine Sicherung herunterladen.',
                'Tolubi can’t save anything right now (storage full or blocked). When you close the app, the progress would be gone. Please download a backup.')}</p>
              <button className="px-btn px-btn--gold px-btn--sm" onClick={exportSave}>{tr('Sicherung herunterladen', 'Download backup')}</button>
            </div>
          )}
          {content}
        </div>
      </motion.div>

      {confirm && (
        <ConfirmDialog danger
          title={confirm.title} text={confirm.text}
          noLabel={tr('Abbrechen', 'Cancel')} yesLabel={confirm.yesLabel}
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
// its page "Vollversion" once the gate is passed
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
          role="dialog" aria-modal="true" aria-label={tr('Elternbereich öffnen', 'Open the parent area')}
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
