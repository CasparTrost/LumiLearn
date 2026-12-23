/**
 * The free version and the full version (one-time purchase, 9,99 €).
 *
 * Five games are free, one per world; the full version opens all of them
 * for every child on this device. Bought on the web: the seller is the
 * operator named in the Impressum, the payment runs through Stripe (a
 * Payment Link, lib/fullVersionConfig.js). Unlocked with the licence key
 * from the order mail, or at once when Stripe sends the parents back to the
 * app (completeCheckout below).
 *
 * What is kept (state.fullVersion, saved in lumilearn_save, per device,
 * never in a backup file):
 *   { key, instanceId, activatedAt, lastCheck, lastTry, test? }  active
 *   { key: LOCAL_KEY, local: true, missingSince?, … }           active, held by Google Play alone
 *                                                               (the USA: no licence server, lib/storeRegion.js)
 *   { revokedAt }                                               refunded / disabled
 *   null                                                        free version
 *
 * Once activated it works offline for good. When online, the key is
 * checked again at most once a month (a failed try waits a day). Only an
 * explicit "not valid" answer from the licence server ends it — a network
 * error, a server error or a rate limit never locks a child out.
 *
 * The licence server is our own: a Firebase function of the operator,
 * reached through the app's own server at /api/licenses (same-origin; see
 * lib/fullVersionConfig.js). Its answers have the shape of Lemon Squeezy's
 * License API, which this client was first written against. No secret key;
 * the requests are form-encoded with "Accept: application/json":
 *   POST {licenseApi}/activate    license_key, instance_name → { activated, error, license_key, instance, meta }
 *   POST {licenseApi}/validate    license_key, instance_id   → { valid, error, license_key, instance, meta }
 *   POST {licenseApi}/deactivate  license_key, instance_id   → { deactivated, error, license_key, meta }
 *   POST {licenseApi}/claim       session_id                 → { license_key }
 * license_key.status: active | disabled (a full refund disables it).
 * A code works on up to three devices.
 *
 * All of this only while the paywall is on (paywallOn below). Off, every
 * game is open, as if every device had the full version, and the licence
 * server is never asked — with one exception: the app opened with
 * ?kauf=cs_… (Stripe's way back after a purchase) fetches and activates
 * that purchase's code whether the paywall is on or not.
 */
import { FULL_VERSION_CONFIG } from './fullVersionConfig.js'
import { tr } from './lang.js'
import { isNativeApp } from './platform.js'
import { deviceModel } from './deviceModel.js'
import { inUsa, serverAllowed } from './storeRegion.js'

/**
 * The shop settings this build uses. The Android app (lib/platform.js)
 * asks the licence server at its full address; the web app through its
 * own server (same-origin).
 */
export function activeConfig() {
  return isNativeApp() ? { ...FULL_VERSION_CONFIG, licenseApi: FULL_VERSION_CONFIG.nativeLicenseApi } : FULL_VERSION_CONFIG
}
/** How this device is named among a code's three (the parents see no list; it helps the operator). */
// i18n-ok: the device's name on the licence server, never shown
export const instanceName = () => (isNativeApp() ? 'Tolubi (Android)' : 'Tolubi (Web)')

/**
 * A device can turn the paywall on for itself (the smoke test does, against
 * the production build), never off: so the key is harmless where the
 * config switches the paywall on for everyone.
 */
export const PAYWALL_KEY = 'lumilearn_paywall'
let forced = null

/**
 * Whether there is a paywall at all: FULL_VERSION_CONFIG.paywall, or the
 * device's test override. Everything that locks a game or speaks of the
 * full version asks this (through hasFullVersion, isLocked, playableOnly,
 * needsRevalidate, the parent area's panel), and nothing else.
 */
export function paywallOn() {
  if (forced !== null) return forced
  if (FULL_VERSION_CONFIG.paywall === true) return true
  try { return globalThis.localStorage?.getItem(PAYWALL_KEY) === '1' } catch { return false }
}

/** Unit tests only: true or false sets the switch, null gives it back to the config and the device. */
export function setPaywallForTests(on) { forced = on == null ? null : !!on }

/** The free games: one per world. */
export const FREE_GAMES = ['number-intro', 'letter-intro', 'shapes-land', 'emotions', 'coloring']
const FREE = new Set(FREE_GAMES)

export const DAY_MS = 24 * 60 * 60 * 1000
export const REVALIDATE_MS = 30 * DAY_MS
export const RETRY_MS = DAY_MS
const TIMEOUT_MS = 12000

// A code that unlocks without asking anyone, for trying the app out. Only
// in a dev build (npm run dev): Vite replaces import.meta.env.DEV by false
// in the build, and the code is gone from it.
export const TEST_CODE = import.meta.env?.DEV ? 'LUMI-TEST-VOLLVERSION' : null

export const isFree = id => FREE.has(id)
/** Whether a code was entered on this device and still holds (the paywall aside). */
export const hasCode = fv => !!(fv && typeof fv.key === 'string' && fv.key && !fv.revokedAt)
/** Whether every game is open: with a code, or without a paywall. */
export const hasFullVersion = fv => !paywallOn() || hasCode(fv)
export const isLocked = (id, fv) => !isFree(id) && !hasFullVersion(fv)
/** The games of a list that can be played with this entitlement. */
export const playableOnly = (mods, fv) => (hasFullVersion(fv) ? mods : mods.filter(m => isFree(m.id)))

/**
 * A purchase only Google Play knows of (lib/playBilling.js): no code, no
 * place at the licence server, nothing to send. `key` is a fixed word, so
 * that everything asking for a code finds one.
 */
export const LOCAL_KEY = 'GOOGLE-PLAY'
export const localFullVersion = now => ({ key: LOCAL_KEY, local: true, instanceId: null, activatedAt: new Date(now).toISOString(), lastCheck: now, lastTry: 0 })
export const isLocal = fv => hasCode(fv) && fv.local === true

/** A saved entitlement as it may be trusted (a save from elsewhere may say anything). */
export function cleanFullVersion(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (raw.revokedAt) return { revokedAt: String(raw.revokedAt) }
  if (typeof raw.key !== 'string' || !raw.key.trim()) return null
  const num = v => (Number.isFinite(v) ? v : 0)
  return {
    key: raw.key.trim(),
    instanceId: typeof raw.instanceId === 'string' ? raw.instanceId : null,
    activatedAt: typeof raw.activatedAt === 'string' ? raw.activatedAt : new Date(0).toISOString(),
    lastCheck: num(raw.lastCheck),
    lastTry: num(raw.lastTry),
    ...(raw.test ? { test: true } : {}),
    ...(raw.local === true ? { local: true } : {}),
    // Google Play no longer names the purchase, since when (a refund, or another Google account)
    ...(raw.local === true && num(raw.missingSince) > 0 ? { missingSince: raw.missingSince } : {}),
    // bought through Google Play (Android app): the purchase, re-checked with Google monthly
    ...(typeof raw.playToken === 'string' && PLAY_TOKEN_RE.test(raw.playToken) ? { playToken: raw.playToken } : {}),
  }
}

/** Whether to ask the licence server again now: a month after the last answer, a day after the last try. */
export function needsRevalidate(fv, now) {
  if (!paywallOn() || !hasCode(fv) || fv.test || fv.local || inUsa() || (fv.playToken && !serverAllowed())) return false
  return now - (fv.lastCheck || 0) >= REVALIDATE_MS && now - (fv.lastTry || 0) >= RETRY_MS
}

/** What the parents typed: no spaces or line breaks from copying the mail. */
export const cleanCode = s => String(s ?? '').replace(/\s+/g, '')

async function post(path, fields, { fetchImpl, config }) {
  // the one door to the licence server: shut in the USA (lib/storeRegion.js)
  if (inUsa()) return { status: 0, data: null }
  const f = fetchImpl ?? globalThis.fetch
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null
  const timer = ctrl ? setTimeout(() => ctrl.abort(), TIMEOUT_MS) : null
  try {
    const res = await f(`${config.licenseApi.replace(/\/$/, '')}/${path}`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams(fields),
      signal: ctrl?.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
    let data = null
    try { data = await res.json() } catch { /* not JSON: a proxy's error page */ }
    return { status: res.status, data }
  } catch {
    // offline, DNS, CORS blocked, timeout: no answer at all
    return { status: 0, data: null }
  } finally {
    if (timer) clearTimeout(timer)
  }
}

const sameId = (want, got) => !want || String(want) === String(got ?? '')

/**
 * Activates a code on this device.
 * → { ok: true, fullVersion } or { ok: false, reason }
 *   reason: 'empty' | 'offline' | 'network' | 'server' | 'invalid' | 'limit' | 'product'
 */
export async function activate(code, { fetchImpl, now = Date.now(), online = true, config = activeConfig(), allowTest = !!TEST_CODE } = {}) {
  const key = cleanCode(code)
  if (!key) return { ok: false, reason: 'empty' }
  if (allowTest && TEST_CODE && key.toUpperCase() === TEST_CODE) {
    return { ok: true, fullVersion: { key: TEST_CODE, instanceId: null, activatedAt: new Date(now).toISOString(), lastCheck: now, lastTry: now, test: true } }
  }
  if (!online) return { ok: false, reason: 'offline' }
  const { status, data } = await post('activate', { license_key: key, instance_name: instanceName() }, { fetchImpl, config })
  if (!status) return { ok: false, reason: 'network' }
  if (status === 429 || status >= 500 || !data) return { ok: false, reason: 'server' }
  if (data.activated !== true) {
    const err = String(data.error ?? '')
    return { ok: false, reason: /limit/i.test(err) ? 'limit' : 'invalid' }
  }
  if (!sameId(config.storeId, data.meta?.store_id) || !sameId(config.productId, data.meta?.product_id)) {
    // not our licence server's answer for this product: let the activation go again
    if (data.instance?.id) post('deactivate', { license_key: key, instance_id: data.instance.id }, { fetchImpl, config })
    return { ok: false, reason: 'product' }
  }
  return {
    ok: true,
    fullVersion: { key, instanceId: data.instance?.id ?? null, activatedAt: new Date(now).toISOString(), lastCheck: now, lastTry: now },
  }
}

/**
 * Asks whether the code is still good (refunded? disabled?).
 * → { outcome: 'valid' | 'revoked' | 'unknown', fullVersion }
 * 'unknown' (no answer, server error, rate limit, an answer that says
 * nothing clear) keeps the full version and only notes the try.
 */
export async function revalidate(fv, { fetchImpl, now = Date.now(), config = activeConfig() } = {}) {
  if (!hasCode(fv) || fv.test || fv.local) return { outcome: 'valid', fullVersion: fv }
  if (fv.playToken) return revalidatePlay(fv, { fetchImpl, now, config })
  const fields = { license_key: fv.key, ...(fv.instanceId ? { instance_id: fv.instanceId } : {}) }
  const { status, data } = await post('validate', fields, { fetchImpl, config })
  const tried = { ...fv, lastTry: now }
  if (!status || status === 429 || status >= 500 || !data) return { outcome: 'unknown', fullVersion: tried }
  if (data.valid === true) return { outcome: 'valid', fullVersion: { ...tried, lastCheck: now } }
  const st = data.license_key?.status
  const explicit = data.valid === false && (status === 404 || st === 'disabled' || st === 'expired' || /not found|disabled|expired/i.test(String(data.error ?? '')))
  if (explicit) return { outcome: 'revoked', fullVersion: { revokedAt: new Date(now).toISOString() } }
  return { outcome: 'unknown', fullVersion: tried }
}

/**
 * "Code auf diesem Gerät entfernen": frees this device's activation at
 * the licence server, so the code can be used on another device. Best
 * effort: offline it is removed here all the same. → true when the server
 * said yes.
 */
export async function deactivate(fv, { fetchImpl, config = activeConfig() } = {}) {
  if (!paywallOn() || !hasCode(fv) || fv.test || !fv.instanceId) return false
  const { status, data } = await post('deactivate', { license_key: fv.key, instance_id: fv.instanceId }, { fetchImpl, config })
  return status >= 200 && status < 300 && data?.deactivated === true
}

/**
 * The way into the checkout. Before the buy button works, the parents tick
 * the consent to the start before the end of the withdrawal period
 * (WAIVER_TEXT in the parent area's panel). So that this can be shown
 * later, the Payment Link is opened with a reference of that consent as
 * Stripe's client_reference_id; the licence server reads it from the
 * Checkout Session and writes it into the order confirmation.
 *
 *   wz1_<seconds since 1970>_<12 random characters a-z0-9>
 *
 * "wz" = Widerrufs-Zustimmung, 1 = the version of the text agreed to: a
 * changed WAIVER_TEXT gets the next number. (Stripe takes letters, digits,
 * "-" and "_", 200 characters at most.)
 */
export const CONSENT_VERSION = 'wz1'
export const CONSENT_PARAM = 'client_reference_id'
export const CONSENT_REF_RE = /^wz1_\d{9,11}_[a-z0-9]{12}$/
const REF_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789'

/** n random characters a-z0-9, from the browser's own random numbers (crypto). */
export function randomChars(n = 12) {
  const bytes = new Uint8Array(n)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, b => REF_CHARS[b % REF_CHARS.length]).join('')
}

/** The reference of a consent given at `now`. `random(n)` gives n characters a-z0-9. */
export function consentReference(now = Date.now(), random = randomChars) {
  const tail = String(random(12))
  if (!/^[a-z0-9]{12}$/.test(tail)) throw new Error('consent reference: 12 characters a-z0-9 expected')
  return `${CONSENT_VERSION}_${Math.floor(now / 1000)}_${tail}`
}

/**
 * The Payment Link with the consent's reference. What the link already
 * carries (other parameters, a hash) stays; a client_reference_id in it is
 * replaced. Only an https address is a shop: anything else gives ''.
 */
export function checkoutUrlWithConsent(baseUrl, now = Date.now(), random = randomChars) {
  let url
  try { url = new URL(String(baseUrl ?? '')) } catch { return '' }
  if (url.protocol !== 'https:') return ''
  url.searchParams.set(CONSENT_PARAM, consentReference(now, random))
  return url.toString()
}

/**
 * Back from the checkout. The Payment Link sends the parents to
 * https://tolubi.com/?kauf={CHECKOUT_SESSION_ID}; with that id the licence
 * server hands out the code of this purchase (for a day; it is also in the
 * order mail), and the device is unlocked without anyone typing it.
 */
export const CHECKOUT_PARAM = 'kauf'
const SESSION_RE = /^cs_[A-Za-z0-9_]{8,250}$/
// The code is made when Stripe tells the licence server about the payment,
// usually a few seconds after the parents are sent back: ask a few times.
export const CLAIM_TRIES = 6
export const CLAIM_WAIT_MS = 2500

/** The checkout session id in the address the app was opened with, or null. */
export function checkoutSessionFromUrl(search) {
  let id = null
  try { id = new URLSearchParams(search ?? '').get(CHECKOUT_PARAM) } catch { return null }
  return typeof id === 'string' && SESSION_RE.test(id) ? id : null
}

/** The address without the checkout parameter (path, other parameters and hash stay). */
export function withoutCheckoutParam(href) {
  try {
    const url = new URL(href)
    if (!url.searchParams.has(CHECKOUT_PARAM)) return href
    url.searchParams.delete(CHECKOUT_PARAM)
    return url.pathname + url.search + url.hash
  } catch { return href }
}

/**
 * Asks the licence server for the code of a paid checkout.
 * → { ok: true, key } or { ok: false, reason }
 *   reason: 'invalid' (not a session id) | 'pending' (not paid yet, or the
 *   payment has not reached the server yet) | 'gone' (the day is over, or
 *   refunded) | 'network' | 'server'
 */
export async function claim(sessionId, { fetchImpl, config = activeConfig() } = {}) {
  if (typeof sessionId !== 'string' || !SESSION_RE.test(sessionId)) return { ok: false, reason: 'invalid' }
  const { status, data } = await post('claim', { session_id: sessionId }, { fetchImpl, config })
  if (!status) return { ok: false, reason: 'network' }
  if (status === 404 && data) return { ok: false, reason: 'pending' }
  if (status === 410) return { ok: false, reason: 'gone' }
  if (status === 400) return { ok: false, reason: 'invalid' }
  const key = status === 200 && typeof data?.license_key === 'string' ? cleanCode(data.license_key) : ''
  return key ? { ok: true, key } : { ok: false, reason: 'server' }
}

/**
 * The whole way back from the checkout: fetch the code, activate it on this
 * device. Waits a little for a payment that has not arrived at the server.
 * It unlocks only through a successful activation, like a typed code, and
 * locks nothing: a failure leaves the device as it was.
 * → { ok: true, fullVersion } or { ok: false, reason }
 *   reason: claim's or activate's
 */
export async function completeCheckout(sessionId, { fetchImpl, now = Date.now(), online = true, config = activeConfig(),
  tries = CLAIM_TRIES, waitMs = CLAIM_WAIT_MS, sleep = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  if (!online) return { ok: false, reason: 'offline' }
  let got = { ok: false, reason: 'pending' }
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(waitMs)
    got = await claim(sessionId, { fetchImpl, config })
    // only "not there yet" and a server hiccup are worth asking again
    if (got.ok || (got.reason !== 'pending' && got.reason !== 'server')) break
  }
  if (!got.ok) return { ok: false, reason: got.reason }
  // never the dev build's test code: this is a real purchase
  return activate(got.key, { fetchImpl, now, online, config, allowTest: false })
}

/** What the parents read when they come back from the checkout. Every failure says where the code is. */
export const CHECKOUT_DONE_TEXT = tr('Danke! Alle Spiele sind jetzt auf diesem Gerät offen. Den Code für weitere Geräte bekommst du per E-Mail.',
  'Thank you! All games are now open on this device. You will get the code for other devices by email.')
const BY_MAIL = tr(' Der Code kommt auch per E-Mail: im Elternbereich unter „Vollversion“ bei „Code eingeben“ eintragen.',
  ' The code also comes by email. In the parent area, tap “See the full version” and enter the code there.')
export const CHECKOUT_FAIL_TEXT = {
  pending: tr('Die Zahlung ist bei uns noch nicht angekommen. Das kann einen Moment dauern, bei manchen Zahlungsarten auch ein paar Tage.',
    'We have not received the payment yet. This can take a moment, or a few days with some payment methods.') + BY_MAIL,
  limit: tr('Der Code ist schon auf zu vielen Geräten aktiv und konnte hier nicht freigeschaltet werden.',
    'The code is already active on too many devices, so it did not work here.') + BY_MAIL,
  offline: tr('Das Gerät ist gerade ohne Internet, deshalb konnte es nicht gleich freigeschaltet werden.',
    'This device is offline right now, so the games could not be unlocked right away.') + BY_MAIL,
  other: tr('Das Freischalten hat gerade nicht von selbst geklappt.', 'The games could not be unlocked automatically this time.') + BY_MAIL,
}
export const checkoutFailText = reason => CHECKOUT_FAIL_TEXT[reason] ?? CHECKOUT_FAIL_TEXT.other

/** What the parent area says when a code was not taken. */
export const REASON_TEXT = {
  empty: tr('Bitte den Code aus der Kauf-E-Mail eingeben.', 'Please enter the code from your purchase.'),
  offline: tr('Zum Freischalten braucht das Gerät einmal Internet. Danach geht alles auch ohne.',
    'To unlock the games, this device needs the internet once. After that, everything works without it.'),
  network: tr('Der Code konnte gerade nicht geprüft werden (keine Verbindung). Bitte später noch einmal versuchen.',
    'The code could not be checked right now (no connection). Please try again later.'),
  server: tr('Der Code konnte gerade nicht geprüft werden. Bitte in ein paar Minuten noch einmal versuchen.',
    'The code could not be checked right now. Please try again in a few minutes.'),
  invalid: tr('Dieser Code ist nicht gültig. Bitte prüfen, ob er ganz und ohne Tippfehler eingegeben ist.',
    'This code is not valid. Please check that it is complete and has no typos.'),
  limit: tr('Dieser Code ist schon auf zu vielen Geräten aktiv. Auf einem alten Gerät „Code auf diesem Gerät entfernen“ wählen, dann klappt es hier.',
    'This code is already active on too many devices. Choose “Remove code from this device” on an old device, then it will work here.'),
  product: tr('Dieser Code gehört nicht zur Tolubi-Vollversion.', 'This code is not for the full version of Tolubi.'),
}

/* ── Google Play (the Android app) ───────────────────────────────────────
   The Android app sells the full version through Google Play Billing
   (lib/playBilling.js talks to Play). What Play hands the app after a
   purchase is a PURCHASE TOKEN; the licence server checks it with Google,
   turns it into an ordinary licence (the same key, the same three devices)
   and acknowledges the purchase to Google:
     POST {licenseApi}/play  purchase_token, product_id, instance_name, instance_id?, device_model?
       → activate's answer, plus license_key.key (no mail on Android: the
         parent area shows the code for further devices)
   The same purchase always comes back as the same key: that is "Kauf
   wiederherstellen" after a reinstall, and the monthly re-check (which
   sends this device's instance_id, so it keeps its place). A reinstall has
   lost that id: the phone's model finds the place again (lib/deviceModel.js). A purchase Play
   reports refunded disables the licence — the answer then says "disabled",
   and the full version ends here like a refunded web purchase. */
export const PLAY_TOKEN_RE = /^[A-Za-z0-9._-]{20,2048}$/

/**
 * A Play purchase token → this device's full version.
 * → { ok: true, fullVersion } or { ok: false, reason }
 *   reason: 'network' | 'server' | 'pending' | 'notfound' | 'revoked' | 'limit' | 'product' | 'invalid'
 */
export async function redeemPlay(token, { fetchImpl, now = Date.now(), instanceId = null, config = activeConfig() } = {}) {
  if (typeof token !== 'string' || !PLAY_TOKEN_RE.test(token)) return { ok: false, reason: 'invalid' }
  // the country is not known, or it is the USA: nothing about the purchase or the device is sent
  if (!serverAllowed()) return { ok: false, reason: 'network' }
  const model = await deviceModel()
  const fields = {
    purchase_token: token, product_id: config.playProductId, instance_name: instanceName(),
    ...(instanceId ? { instance_id: instanceId } : {}),
    ...(model ? { device_model: model } : {}),
  }
  const { status, data } = await post('play', fields, { fetchImpl, config })
  if (!status) return { ok: false, reason: 'network' }
  if (status === 429 || status >= 500 || !data) return { ok: false, reason: 'server' }
  if (status === 202) return { ok: false, reason: 'pending' }
  if (data.activated !== true) {
    if (/limit/i.test(String(data.error ?? ''))) return { ok: false, reason: 'limit' }
    if (data.license_key?.status === 'disabled') return { ok: false, reason: 'revoked' }
    return { ok: false, reason: status === 404 ? 'notfound' : 'invalid' }
  }
  if (!sameId(config.storeId, data.meta?.store_id) || !sameId(config.productId, data.meta?.product_id)) return { ok: false, reason: 'product' }
  const key = cleanCode(data.license_key?.key)
  if (!key) return { ok: false, reason: 'server' }
  return {
    ok: true,
    fullVersion: { key, instanceId: data.instance?.id ?? null, activatedAt: new Date(now).toISOString(), lastCheck: now, lastTry: now, playToken: token },
  }
}

/** The monthly re-check of a Play purchase: Google's answer through /play. Only "disabled" ends it. */
async function revalidatePlay(fv, { fetchImpl, now, config }) {
  const r = await redeemPlay(fv.playToken, { fetchImpl, now, instanceId: fv.instanceId, config })
  const tried = { ...fv, lastTry: now }
  if (r.ok) return { outcome: 'valid', fullVersion: { ...tried, lastCheck: now, ...(r.fullVersion.instanceId ? { instanceId: r.fullVersion.instanceId } : {}) } }
  if (r.reason === 'revoked') return { outcome: 'revoked', fullVersion: { revokedAt: new Date(now).toISOString() } }
  return { outcome: 'unknown', fullVersion: tried }
}

/** What the parent area of the Android app says when a Play purchase did not unlock. */
export const PLAY_REASON_TEXT = {
  cancelled: '',
  pending: tr('Der Kauf ist bei Google Play noch nicht abgeschlossen. Sobald Google Play die Zahlung bestätigt, wird Tolubi hier freigeschaltet.',
    'The purchase is not complete at Google Play yet. As soon as Google Play confirms the payment, Tolubi unlocks here.'),
  none: tr('Für das Google-Konto auf diesem Gerät hat Google Play keinen Kauf der Vollversion gefunden.',
    'Google Play found no purchase of the full version for the Google account on this device.'),
  offline: tr('Zum Freischalten braucht das Gerät einmal Internet. Danach geht alles auch ohne.',
    'To unlock the games, this device needs the internet once. After that, everything works without it.'),
  network: tr('Der Kauf konnte gerade nicht geprüft werden (keine Verbindung). Bitte später „Kauf wiederherstellen“ wählen.',
    'The purchase could not be checked right now (no connection). Please choose “Restore purchase” later.'),
  server: tr('Der Kauf konnte gerade nicht geprüft werden. Bitte in ein paar Minuten „Kauf wiederherstellen“ wählen.',
    'The purchase could not be checked right now. Please choose “Restore purchase” in a few minutes.'),
  store: tr('Google Play ist auf diesem Gerät gerade nicht erreichbar. Bitte später noch einmal versuchen.',
    'Google Play cannot be reached on this device right now. Please try again later.'),
  notfound: tr('Google Play kennt diesen Kauf nicht. Bitte „Kauf wiederherstellen“ wählen.',
    'Google Play does not know this purchase. Please choose “Restore purchase”.'),
  revoked: tr('Dieser Kauf wurde erstattet oder storniert und schaltet nichts mehr frei.',
    'This purchase was refunded or canceled and no longer unlocks anything.'),
  limit: tr('Die Vollversion ist schon auf drei Geräten aktiv. Auf einem alten Gerät im Elternbereich „Code auf diesem Gerät entfernen“ wählen, dann klappt es hier.',
    'The full version is already active on three devices. Choose “Remove code from this device” in the parent area of an old device, then it will work here.'),
  product: tr('Dieser Kauf gehört nicht zur Tolubi-Vollversion.', 'This purchase is not for the full version of Tolubi.'),
  invalid: tr('Der Kauf konnte nicht freigeschaltet werden. Bitte „Kauf wiederherstellen“ wählen.',
    'The purchase could not be unlocked. Please choose “Restore purchase”.'),
  // the USA: the age of the Google account (lib/ageSignals.js)
  'age-verify': tr('Google Play muss zuerst das Alter dieses Google-Kontos prüfen. Bitte die App „Play Store“ öffnen, die Prüfung dort abschließen und dann noch einmal versuchen.',
    'Google Play first needs to check the age of this Google account. Please open the Play Store app, finish the check there, and then try again.'),
  'age-parent': tr('Bei Google Play fehlt noch die Zustimmung eines Elternteils zu diesem Google-Konto. Danach klappt der Kauf hier.',
    'Google Play is still missing a parent’s approval for this Google account. After that, you can buy here.'),
  'age-minor': tr('Dieses Google-Konto gehört laut Google Play jemandem unter 18. Bitte mit dem Google-Konto eines Elternteils kaufen.',
    'According to Google Play, this Google account belongs to someone under 18. Please buy with a parent’s Google account.'),
  'age-unknown': tr('Google Play hat gerade nicht beantwortet, ob mit diesem Google-Konto gekauft werden darf. Bitte die App „Play Store“ aktualisieren und später noch einmal versuchen.',
    'Google Play could not tell us whether this Google account may buy here. Please update the Play Store app and try again later.'),
}
