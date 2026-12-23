/**
 * The age of the Google account before a purchase in the USA (the Android app).
 *
 * Some US states (Texas, from 1 January 2027 California, later more) oblige
 * the app store to tell an app the age range of an account and whether a
 * parent has approved, and oblige the app to ask for it. Google Play answers
 * through its Age Signals API (TolubiAgePlugin.java).
 *
 * What Tolubi does with it, and all it does with it: the full version can be
 * bought only where the answer is an adult's, or a child's account a parent
 * manages (there Google Play asks the parent for every purchase itself). The
 * games need no answer. They are made for children, whoever holds the device.
 *
 * The answer is never saved, never sent anywhere, and used for nothing else.
 * It lives in this module until the app is closed. Google's terms for the API
 * and the state laws ask for exactly that.
 *
 * Where no such law applies nothing is asked beyond whether one does, and
 * where the purchase is not in the USA not even that (lib/playBilling.js).
 */
import { isNativeApp } from './platform.js'

// Google's values (com.google.android.play.agesignals.model)
export const STATUS = { SHARED: 1, NOT_SHARED: 2, VERIFICATION_REQUIRED: 3 }
export const SOURCE = { PARENT: 2 }               // TIER_B: the age is managed by a parent
export const CHANGE = { APPROVED: 1, PENDING: 2, DECLINED: 3 }
export const ADULT = 18

let injected = null
let plugin = null
let last = null        // the last verdict of this run

/** Unit tests only: a stand-in for the plugin (null removes it). */
export function setAgePluginForTests(p) { injected = p ?? null; last = null }

// in a box: a Capacitor plugin answers "then" too (lib/playBilling.js loadStore)
async function box() {
  if (injected) return { age: injected }
  if (!isNativeApp()) return { age: null }
  if (!plugin) {
    try { const { registerPlugin } = await import('@capacitor/core'); plugin = { age: registerPlugin('TolubiAge') } }
    catch { return { age: null } }
  }
  return plugin
}

const num = v => (Number.isInteger(v) ? v : null)

/**
 * Google's two answers → whether this account may buy here.
 * → { ok: true } | { ok: false, reason }
 *   'age-verify'  the account's age is not checked yet (in the Play Store app)
 *   'age-parent'  a parent has not approved, or has declined
 *   'age-minor'   under 18, and no parent manages the account
 *   'age-unknown' no clear answer: no purchase, never a guess
 */
export function verdict(duty, signal) {
  if (!duty || duty.error !== undefined || typeof duty.mandatory !== 'boolean') return { ok: false, reason: 'age-unknown' }
  if (!duty.mandatory) return { ok: true }
  if (!signal || signal.error !== undefined) return { ok: false, reason: 'age-unknown' }
  if (signal.status === STATUS.VERIFICATION_REQUIRED) return { ok: false, reason: 'age-verify' }
  if (signal.status !== STATUS.SHARED) return { ok: false, reason: 'age-unknown' }
  if (signal.change === CHANGE.PENDING || signal.change === CHANGE.DECLINED) return { ok: false, reason: 'age-parent' }
  const lower = num(signal.lower)
  if (lower === null) return { ok: false, reason: 'age-unknown' }
  if (lower >= ADULT) return { ok: true }
  return signal.source === SOURCE.PARENT ? { ok: true } : { ok: false, reason: 'age-minor' }
}

const wait = ms => new Promise(r => setTimeout(r, ms))

// Play's errors are mostly passing ones: asked again, a little later each time
async function ask(fn, { tries, sleep }) {
  let r = null
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(500 * 2 ** (i - 1))
    r = await fn().catch(() => ({ error: 0 }))
    if (r && r.error === undefined) return r
  }
  return r ?? { error: 0 }
}

/** Asks Play now. → verdict() */
export async function checkAge({ tries = 3, sleep = wait } = {}) {
  const { age } = await box()
  if (!age) return (last = { ok: false, reason: 'age-unknown' })
  const duty = await ask(() => age.duty(), { tries, sleep })
  const signal = duty.mandatory === true ? await ask(() => age.signal(), { tries, sleep }) : null
  return (last = verdict(duty, signal))
}

/** The verdict of this run, or null before the first question. */
export const lastAge = () => last
