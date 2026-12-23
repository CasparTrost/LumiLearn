/**
 * The country of this device's Google Play account, and what follows from it
 * (the Android app only).
 *
 * In the USA the app sends nothing to us at all. Children's privacy law there
 * (COPPA, and state laws such as Vermont's) hangs on an operator COLLECTING
 * data from an app made for children, an identifier of the device included.
 * So the licence server, which everywhere else gives a purchase its code and
 * its three places, is never asked there: Google Play holds the purchase, and
 * the app reads it on the device (lib/playBilling.js, the "local" purchase).
 *
 * The rule is kept at the one door every request goes through
 * (lib/fullVersion.js post): in the USA it is shut. And as long as Play has
 * not named the country, a purchase is not sent either (redeemPlay); only a
 * code the parents type in is, which nobody has who bought in the USA.
 *
 * Play's country is asked anew at every start. The last answer is kept on the
 * device (the country alone), for a start without the internet.
 */
import { useSyncExternalStore } from 'react'
import { isNativeApp } from './platform.js'

export const REGION_KEY = 'lumi_country'

/** The USA and the territories where its federal law applies, should Play name them apart. */
export const LOCAL_ONLY = new Set(['US', 'PR', 'GU', 'VI', 'AS', 'MP', 'UM'])

const clean = c => (typeof c === 'string' && /^[A-Za-z]{2}$/.test(c.trim()) ? c.trim().toUpperCase() : '')
const saved = () => { try { return clean(globalThis.localStorage?.getItem(REGION_KEY)) } catch { return '' } }

let country = null          // null: not read yet on this run
const listeners = new Set()

/** The country as far as it is known ('' = unknown). */
export function storeCountry() {
  if (country === null) country = saved()
  return country
}

function setCountry(c) {
  if (c === storeCountry()) return
  country = c
  try { globalThis.localStorage?.setItem(REGION_KEY, c) } catch { /* storage blocked: known for this run */ }
  for (const l of listeners) l()
}

/** Asks Play (the plugin, lib/playBilling.js loadStore). An empty or failed answer changes nothing. */
export async function refreshCountry(store) {
  try {
    const c = clean((await store.getStorefront())?.countryCode)
    if (c) setCountry(c)
  } catch { /* no Play, an old plugin: what was known stays */ }
  return storeCountry()
}

/** Whether a Google Play purchase may go to the licence server: only where the country is known and not the USA. (The web has no such purchase.) */
export const serverAllowed = () => !isNativeApp() || (storeCountry() !== '' && !LOCAL_ONLY.has(storeCountry()))
/** Whether this is a device of the USA, as far as is known. */
export const inUsa = () => isNativeApp() && LOCAL_ONLY.has(storeCountry())

const subscribe = l => { listeners.add(l); return () => listeners.delete(l) }
/** The country, for a component that changes with it. */
export const useStoreCountry = () => useSyncExternalStore(subscribe, storeCountry, storeCountry)

/** Unit tests only: a country ('' = unknown), or null to read it anew. */
export function setCountryForTests(c) { country = c === null ? null : clean(c); for (const l of listeners) l() }
