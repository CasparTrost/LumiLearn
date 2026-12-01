/**
 * The free version and the full version (one-time purchase, 9,99 €).
 *
 * Five games are free, one per world; the full version opens all of them
 * for every child on this device. Bought on the web (Lemon Squeezy, the
 * merchant of record), unlocked with the licence key from the order mail.
 *
 * What is kept (state.fullVersion, saved in lumilearn_save, per device,
 * never in a backup file):
 *   { key, instanceId, activatedAt, lastCheck, lastTry, test? }  active
 *   { revokedAt }                                               refunded / disabled
 *   null                                                        free version
 *
 * Once activated it works offline for good. When online, the key is
 * checked again at most once a month (a failed try waits a day). Only an
 * explicit "not valid" answer from Lemon Squeezy ends it — a network
 * error, a server error or a rate limit never locks a child out.
 *
 * License API (no secret key; the docs' requests are form-encoded with
 * "Accept: application/json", which a browser sends without a CORS
 * preflight):
 *   POST {licenseApi}/activate    license_key, instance_name → { activated, error, license_key, instance, meta }
 *   POST {licenseApi}/validate    license_key, instance_id   → { valid, error, license_key, instance, meta }
 *   POST {licenseApi}/deactivate  license_key, instance_id   → { deactivated, error, license_key, meta }
 * license_key.status: inactive | active | expired | disabled.
 *
 * All of this only while the paywall is on (paywallOn below). Off, every
 * game is open, as if every device had the full version, and the License
 * API is never asked.
 */
import { FULL_VERSION_CONFIG } from './fullVersionConfig.js'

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
  }
}

/** Whether to ask Lemon Squeezy again now: a month after the last answer, a day after the last try. */
export function needsRevalidate(fv, now) {
  if (!paywallOn() || !hasCode(fv) || fv.test) return false
  return now - (fv.lastCheck || 0) >= REVALIDATE_MS && now - (fv.lastTry || 0) >= RETRY_MS
}

/** What the parents typed: no spaces or line breaks from copying the mail. */
export const cleanCode = s => String(s ?? '').replace(/\s+/g, '')

async function post(path, fields, { fetchImpl, config }) {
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
export async function activate(code, { fetchImpl, now = Date.now(), online = true, config = FULL_VERSION_CONFIG, allowTest = !!TEST_CODE } = {}) {
  const key = cleanCode(code)
  if (!key) return { ok: false, reason: 'empty' }
  if (allowTest && TEST_CODE && key.toUpperCase() === TEST_CODE) {
    return { ok: true, fullVersion: { key: TEST_CODE, instanceId: null, activatedAt: new Date(now).toISOString(), lastCheck: now, lastTry: now, test: true } }
  }
  if (!online) return { ok: false, reason: 'offline' }
  const { status, data } = await post('activate', { license_key: key, instance_name: 'LumiLearn (Web)' }, { fetchImpl, config })
  if (!status) return { ok: false, reason: 'network' }
  if (status === 429 || status >= 500 || !data) return { ok: false, reason: 'server' }
  if (data.activated !== true) {
    const err = String(data.error ?? '')
    return { ok: false, reason: /limit/i.test(err) ? 'limit' : 'invalid' }
  }
  if (!sameId(config.storeId, data.meta?.store_id) || !sameId(config.productId, data.meta?.product_id)) {
    // a key of another Lemon Squeezy product: let its activation go again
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
export async function revalidate(fv, { fetchImpl, now = Date.now(), config = FULL_VERSION_CONFIG } = {}) {
  if (!hasCode(fv) || fv.test) return { outcome: 'valid', fullVersion: fv }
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
 * Lemon Squeezy, so the code can be used on another device. Best effort:
 * offline it is removed here all the same. → true when Lemon Squeezy said yes.
 */
export async function deactivate(fv, { fetchImpl, config = FULL_VERSION_CONFIG } = {}) {
  if (!paywallOn() || !hasCode(fv) || fv.test || !fv.instanceId) return false
  const { status, data } = await post('deactivate', { license_key: fv.key, instance_id: fv.instanceId }, { fetchImpl, config })
  return status >= 200 && status < 300 && data?.deactivated === true
}

/** What the parent area says when a code was not taken. */
export const REASON_TEXT = {
  empty: 'Bitte den Code aus der Kauf-E-Mail eingeben.',
  offline: 'Zum Freischalten braucht das Gerät einmal Internet. Danach geht alles auch ohne.',
  network: 'Der Code konnte gerade nicht geprüft werden (keine Verbindung). Bitte später noch einmal versuchen.',
  server: 'Der Code konnte gerade nicht geprüft werden. Bitte in ein paar Minuten noch einmal versuchen.',
  invalid: 'Dieser Code ist nicht gültig. Bitte prüfen, ob er ganz und ohne Tippfehler eingegeben ist.',
  limit: 'Dieser Code ist schon auf zu vielen Geräten aktiv. Auf einem alten Gerät „Code auf diesem Gerät entfernen“ wählen, dann klappt es hier.',
  product: 'Dieser Code gehört nicht zur LumiLearn-Vollversion.',
}
