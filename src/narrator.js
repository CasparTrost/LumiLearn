/**
 * LumiLearn Narrator — der einzige Kanal für alles Gesprochene.
 *
 * Vorher gab es zwei voneinander unabhängige Abspieler: `voice` für
 * aufgenommene MP3s und `speak` für die Sprachsynthese. `voice.play()` stoppte
 * die laufende Aufnahme, aber nicht die Sprachausgabe; `speak()` brach die
 * Sprachausgabe ab, aber nicht die Aufnahme. Wer beides benutzte — und das tun
 * mehrere Spiele — bekam zwei Stimmen übereinander. Dazu kam, dass eine neue
 * Runde ihre Ansage per setTimeout startete, während der Satz davor noch lief.
 *
 * Jetzt läuft alles durch eine Warteschlange: Wer etwas Neues sagen will,
 * stoppt zuerst alles Laufende. Abschnitte innerhalb *einer* Ansage warten
 * aufeinander, statt sich zu überlagern.
 */

import { asset, BASE } from './lib/assets.js'
import { tr } from './lib/lang.js'

let seq      = 0      // wird bei jedem Abbruch erhöht; veraltete Schritte steigen aus
let audioEl  = null
let lastKey  = null   // was gerade läuft — für skipIfSame (Hover-Vorlesen)
let running  = false
let level    = null   // Vorrang dessen, was gerade läuft
let lockedAt = 0      // seit wann Vorschauen gesperrt sind (0 = frei)
let cancelAt = 0      // wann zuletzt abgebrochen wurde
let voiceVolume = 1   // Lautstärke der Sprache, im Elternbereich einstellbar
// The recording that was started last and when it ended (or started, while
// it runs): the results screen asks, so that it does not praise a second
// time right after the game did (screens/ResultsScreen.jsx).
let said = { src: null, at: 0 }
export const lastSaid = () => said

// Nach einem Abbruch darf nicht sofort gesprochen werden: ruft man
// speechSynthesis.speak() im selben Tick wie cancel(), verschluckt Chrome den
// Wortanfang — aus "König" wird "…ig". Ein kurzer Abstand genügt.
const CANCEL_GUARD_MS = 180
// Sicherheitsnetz: kündigt ein Spiel eine Ansage an, die nie kommt, bleibt das
// Vorlesen sonst für immer gesperrt.
const LOCK_MAX_MS = 12000

// Wer wissen will, ob gerade gesprochen wird (die Hintergrundmusik leiser
// dreht, solange Lumi redet).
const listeners = new Set()
export function onNarrationChange(fn) { listeners.add(fn); return () => listeners.delete(fn) }
/** Is Lumi speaking right now? */
export const isNarrating = () => running
function setRunning(v) {
  if (running === v) return
  running = v
  listeners.forEach(fn => { try { fn(v) } catch { /* ignore */ } })
}

function resolveAsset(src) {
  if (!src) return src
  if (src.startsWith('http') || src.startsWith(BASE) || src.startsWith('/')) return src
  return asset(src)
}

// Emojis und Sonderzeichen raus, sonst buchstabiert die Stimme sie aus.
export function cleanText(text) {
  return String(text)
    // eigene Bilder (:px-tisch:, siehe lib/emojiArt.jsx) sind nur zum Ansehen
    .replace(/:px-[a-z0-9-]+:/g, '')
    .replace(/[\u{1F300}-\u{1FFFF}]/gu, '')
    // Rechen- und Maßzeichen in Wörter, bevor der Zeichenfilter sie löscht:
    // aus "20× ihre Körpergröße" wurde sonst "20 ihre Körpergröße"
    .replace(/\s*[×✕]\s*/g, tr(' mal ', ' times '))
    .replace(/km\/h/g, tr('Kilometer pro Stunde', 'kilometers per hour'))
    .replace(/(\d)\s*\+\s*(\d)/g, '$1 plus $2')
    .replace(/(\d)\s*[−]\s*(\d)/g, '$1 minus $2')
    .replace(/(\d)\s*=\s*/g, tr('$1 ist ', '$1 is '))
    .replace(/(\d)\s*%/g, tr('$1 Prozent', '$1 percent'))
    // Ein Gedankenstrich ist eine Atempause. Er wurde vorher ersatzlos
    // gelöscht, und die Stimme las "Hilfe holen das ist eine gute Idee" in
    // einem Zug durch.
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/[^\w\säöüÄÖÜß.,!?'’-]/g, '')
    // Wörter in Großbuchstaben buchstabieren deutsche Stimmen gern — aus der
    // Silbe "KRO" wird "K-R-O". In den Spielen stehen Silben und Wörter oft
    // groß da; gesprochen werden sollen sie als Wort. Ein einzelner
    // Großbuchstabe bleibt, der ist als Buchstabenname gemeint.
    .replace(/[A-ZÄÖÜ]{2,}/g, w => w[0] + w.slice(1).toLowerCase())
    .replace(/\s{2,}/g, ' ')
    .trim()
}

/**
 * Ruft `cb` auf, sobald nichts mehr gesprochen wird — frühestens nach `minMs`,
 * spätestens nach `maxMs`.
 *
 * Gedacht für den Übergang ans Ende eines Spiels. Vorher schalteten die Spiele
 * nach fester Zeit weiter: "Super! Du hast das Labyrinth gemeistert!" dauert
 * länger als die eingestellten 2200 ms, also wurde der Satz vom
 * Bildschirmwechsel mitten drin abgeschnitten — und die Ansage des nächsten
 * Bildschirms gleich mit. Eine feste Zeit kann nicht wissen, wie lange
 * gesprochen wird; der Erzähler weiß es.
 *
 * maxMs ist das Sicherheitsnetz: hängt die Sprachausgabe, kommt das Kind
 * trotzdem weiter.
 */
export function afterNarration(cb, { minMs = 0, maxMs = 9000 } = {}) {
  let fired = false
  const t0 = Date.now()
  let minTimer = null
  const fire = () => {
    if (fired) return
    fired = true
    off(); clearTimeout(minTimer); clearTimeout(hardTimer)
    cb()
  }
  const check = () => {
    if (fired) return
    clearTimeout(minTimer)
    if (running) return                      // es wird noch gesprochen
    const rest = Math.max(0, minMs - (Date.now() - t0))
    minTimer = setTimeout(() => { if (!running) fire() }, rest)
  }
  const off = onNarrationChange(check)
  const hardTimer = setTimeout(fire, maxMs)
  check()
  return () => { if (!fired) { fired = true; off(); clearTimeout(minTimer); clearTimeout(hardTimer) } }
}

/**
 * Sperrt das Vorlesen beim Darüberfahren, bis die nächste richtige Ansage
 * durchgelaufen ist. Ein Spiel ruft das auf, sobald eine neue Aufgabe
 * beginnt — also bevor die Ansage überhaupt startet.
 *
 * Ohne diese Sperre gibt es ein Zeitfenster zwischen "neue Aufgabe" und
 * "Ansage beginnt" (Ladezeit der Aufnahme, kurze Verzögerung), in dem eine
 * Vorschau durchrutscht. Das passiert sogar ungewollt: nach "Weiter" liegt die
 * neue Antwort unter dem ruhenden Mauszeiger, und schon spricht sie los.
 */
export function setVoiceVolume(v) { voiceVolume = Math.max(0, Math.min(1, v)) }

export function lockPreviews() {
  lockedAt = Date.now()
}

export function stopNarration() {
  seq++
  if (running) cancelAt = Date.now()
  setRunning(false)
  lastKey = null
  level = null
  if (audioEl) { try { audioEl.pause() } catch { /* ignore */ } audioEl = null }
  if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel()
}

/**
 * Beim Verlassen eines Spiels: Lumis Lob nach der letzten richtigen Antwort
 * darf zu Ende klingen (die Ergebnisseite wartet darauf), alles andere
 * verstummt. Der Zurück-Knopf ruft weiter stopNarration() und stoppt sofort.
 */
export function leaveGame() {
  if (running && lastKey && /audio\/lumi\/(en\/)?rueckmeldung\//.test(lastKey)) return
  stopNarration()
}

// Lumis kurze Rückmeldungen liegen vorgeladen bereit: eine erst beim Lob
// geladene Datei verschluckte auf manchen Geräten den ersten Laut ("…uper!")
const ready = new Map()
export function preloadVoice(srcs) {
  if (typeof Audio === 'undefined') return
  for (const src of srcs) {
    if (!src || ready.has(src)) continue
    try { const a = new Audio(resolveAsset(src)); a.preload = 'auto'; ready.set(src, a) } catch { /* ignore */ }
  }
}

/**
 * Sagt eine Folge von Abschnitten nacheinander.
 *
 * @param parts  [{ src?, text?, rate?, pitch?, lang?, gap? }]
 *               `src` ist eine Aufnahme, `text` der gesprochene Ersatz, wenn
 *               die Datei fehlt oder gar keine hinterlegt ist. `gap` ist eine
 *               Pause in Millisekunden *vor* dem Abschnitt.
 * @param opts   { onEnd, skipIfSame, priority }
 *               skipIfSame verhindert das Neustarten derselben Ansage — damit
 *               das Vorlesen beim Darüberfahren nicht bei jeder Mausbewegung
 *               von vorne beginnt.
 *
 *               priority 'preview' ist für alles, was das Kind nebenbei
 *               auslöst, ohne es zu wollen — vor allem das Vorlesen beim
 *               Darüberfahren. Eine Vorschau unterbricht NIE eine laufende
 *               Ansage; sie wird dann einfach verworfen. Damit wird das
 *               Vorlesen faktisch erst nach der Fragestellung wirksam, ohne
 *               dass ein Spiel dafür irgendetwas verwalten muss. Untereinander
 *               dürfen Vorschauen sich ablösen: die Maus wandert weiter, und
 *               das zuletzt berührte Wort gewinnt.
 */
/**
 * Nur Lumis aufgenommene Stimme (public/audio/lumi, siehe lib/lumiLines.js).
 * Die Browserstimme und die älteren Aufnahmen klangen anders, sagten lange
 * Sätze und wiederholten sich ständig — sie sind vorerst stumm. Ein Abschnitt
 * ohne passende Aufnahme entfällt einfach; wer auf das Ende wartet (onEnd,
 * afterNarration), kommt trotzdem sofort weiter.
 */
const RECORDED_ONLY = true
export const isLumiVoice = p => !!p?.src && /(^|\/)audio\/lumi\//.test(p.src)

/** Pause zwischen zwei Abschnitten einer Ansage, in Millisekunden. */
export const PART_GAP_MS = 450
/** Die Pause vor dem Abschnitt `index`: vor dem ersten nur die eigene, sonst mindestens PART_GAP_MS. */
export const partGap = (p, index) => (index === 0 ? (p?.gap ?? 0) : Math.max(p?.gap ?? 0, PART_GAP_MS))

export function narrate(parts, { onEnd, skipIfSame = false, priority = 'normal' } = {}) {
  const list = (Array.isArray(parts) ? parts : [parts])
    .filter(p => p && (p.src || p.text))
    .filter(p => !RECORDED_ONLY || isLumiVoice(p))
  if (!list.length) { onEnd?.(); return }

  const key = list.map(p => p.src ?? p.text).join('|')
  if (skipIfSame && running && key === lastKey) return
  // Nebenbei ausgelöstes Vorlesen wartet nicht, es entfällt.
  if (priority === 'preview') {
    if (running && level !== 'preview') return
    if (lockedAt && Date.now() - lockedAt < LOCK_MAX_MS) return
  }

  stopNarration()
  const mySeq = ++seq
  lastKey = key
  level = priority
  setRunning(true)

  let i = 0
  const finish = () => {
    if (mySeq !== seq) return
    setRunning(false)
    lastKey = null
    // Erst wenn eine richtige Ansage vollständig durch ist, wird das Vorlesen
    // wieder frei. Ein Abbruch zählt nicht — dann kommt gleich etwas Neues.
    if (level === 'normal') lockedAt = 0
    level = null
    onEnd?.()
  }

  const next = () => {
    if (mySeq !== seq) return          // etwas Neueres hat übernommen
    if (i >= list.length) { finish(); return }
    const p = list[i++]
    const go = () => (p.src ? playClip(p, next, mySeq) : speakPart(p, next, mySeq))
    // Zwischen zwei Abschnitten immer eine hörbare Pause: die Aufnahmen sind
    // knapp geschnitten, ohne Pause klebten zwei Sätze aneinander.
    const gap = partGap(p, i - 1)
    if (gap) setTimeout(() => { if (mySeq === seq) go() }, gap)
    else go()
  }

  // Ein Abschnitt darf die Kette nicht anhalten, wenn sein Ende-Ereignis
  // ausbleibt: Chrome verschluckt es bei längeren Sätzen gelegentlich, und ohne
  // installierte Stimme kommt es gar nicht. Deshalb bekommt jeder Abschnitt
  // einen Wächter, der nach der geschätzten Dauer weiterschaltet.
  const once = (done, s, ms) => {
    let fired = false
    const t = setTimeout(() => { if (!fired) { fired = true; if (s === seq) done() } }, ms)
    return () => { if (fired) return; fired = true; clearTimeout(t); if (s === seq) done() }
  }

  const playClip = (p, done, s) => {
    try {
      const pre = ready.get(p.src)
      const a = pre ?? new Audio(resolveAsset(p.src))
      if (pre) { try { a.currentTime = 0 } catch { /* ignore */ } }
      a.volume = voiceVolume
      audioEl = a
      let failed = false
      // The watchdog waits as long as the clip is: a help text runs for up
      // to 25 seconds, and after a flat 15 the narrator counted as silent
      // while Lumi was still talking (what waits for her went on too early)
      let over = false, guard = null
      const hand = () => { if (over) return; over = true; clearTimeout(guard); if (s === seq) done() }
      const watch = ms => { clearTimeout(guard); if (!over) guard = setTimeout(hand, ms) }
      const byLength = () => { if (Number.isFinite(a.duration) && a.duration > 0) watch(a.duration * 1000 + 2000) }
      watch(15000)
      byLength()
      a.addEventListener('loadedmetadata', byLength, { once: true })
      said = { src: p.src, at: Date.now() }
      const onFail = () => {
        // error-Ereignis und abgelehntes play() kommen beide — nur einmal
        // ersatzweise sprechen, sonst sagt die Stimme alles doppelt
        if (failed) return
        failed = true
        if (s !== seq) return
        // Fehlt die Aufnahme, springt die Sprachsynthese ein — lieber eine
        // Roboterstimme als Stille (nicht, solange nur Lumis Stimme spricht).
        if (p.text && !RECORDED_ONLY) speakPart(p, done, s); else hand()
      }
      a.addEventListener('error', onFail, { once: true })
      a.addEventListener('ended', () => { if (said.src === p.src) said = { src: p.src, at: Date.now() }; if (!failed) hand() }, { once: true })
      a.play().catch(onFail)
    } catch { if (p.text && !RECORDED_ONLY) speakPart(p, done, s); else done() }
  }

  const speakPart = (p, done, s) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) { done(); return }
    const clean = cleanText(p.text ?? '')
    if (!clean) { done(); return }
    // Abstand zum letzten Abbruch einhalten, sonst fehlt der Wortanfang.
    const wait = Math.max(0, CANCEL_GUARD_MS - (Date.now() - cancelAt))
    if (wait > 0) { setTimeout(() => { if (s === seq) speakNow(p, done, s) }, wait); return }
    speakNow(p, done, s)
  }

  const speakNow = (p, done, s) => {
    const clean = cleanText(p.text ?? '')
    const rate = p.rate ?? 0.85
    // grobe Schätzung: ~13 Zeichen pro Sekunde bei Tempo 1, plus Puffer
    const hand = once(done, s, Math.min(20000, 900 + (clean.length / 13 / rate) * 1000 + 900))
    const u = new SpeechSynthesisUtterance(clean)
    u.rate  = rate
    u.volume = voiceVolume
    u.pitch = p.pitch ?? 1.05
    u.lang  = p.lang || tr('de-DE', 'en-US')
    u.addEventListener('end', hand, { once: true })
    u.addEventListener('error', hand, { once: true })
    window.speechSynthesis.speak(u)
  }

  next()
}
