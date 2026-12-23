/**
 * Buying the full version in the Android app: Google Play Billing.
 *
 * Google Play's payments policy wants digital content bought inside an app
 * from Play to go through Play's own billing, so the Android app never shows
 * the web shop (the Stripe Payment Link). The purchase itself is Play's
 * dialog; what the app does around it:
 *
 *   buy()      Play's purchase dialog for the one in-app product
 *              (FULL_VERSION_CONFIG.playProductId), then the purchase token
 *              goes to the licence server (lib/fullVersion.js redeemPlay),
 *              which checks it with Google, issues the licence and only then
 *              ACKNOWLEDGES the purchase to Google.
 *   restore()  "Kauf wiederherstellen": asks Play for this Google account's
 *              purchases and redeems ours — after a reinstall, or on a second
 *              phone or tablet with the same account.
 *   settle()   at every start: a purchase Play holds but this device has not
 *              unlocked (the app was closed while paying, a pending payment
 *              that has gone through since) is redeemed quietly; one that is
 *              unlocked but not yet acknowledged is sent again, so the server
 *              acknowledges it (Play refunds a purchase nobody acknowledges
 *              within three days).
 *
 * With the licence server the app never acknowledges a purchase itself (the
 * plugin is configured so, capacitor.config.json): acknowledging before the
 * licence exists would take the money and could lose the purchase.
 *
 * WITHOUT THE LICENCE SERVER. In the USA, and as long as Play has not named
 * the country, nothing is sent to us (lib/storeRegion.js): Play's word on
 * this device is the licence ("local", lib/fullVersion.js). The app then
 * acknowledges the purchase itself, right after unlocking, and again at the
 * next start if that failed. Before the purchase it asks Play for the age of
 * the account where a US law wants that (lib/ageSignals.js). There is no code
 * and no count of devices: every device with the same Google account restores
 * the purchase from Play. A local purchase ends when Play has not named it
 * for MISSING_MS (refunded, or the Google account is gone from the device).
 * Should the country turn out to be another one, the purchase is redeemed at
 * the licence server like any other and gets its code.
 *
 * The plugin is @capgo/native-purchases (MPL-2.0, Play Billing Library,
 * no account at any third party). It is loaded only in the Android build
 * (lib/platform.js): the web bundle has no trace of it.
 */
import { FULL_VERSION_CONFIG } from './fullVersionConfig.js'
import { redeemPlay, localFullVersion, isLocal, DAY_MS } from './fullVersion.js'
import { isNativeApp } from './platform.js'
import { refreshCountry, serverAllowed } from './storeRegion.js'
import { checkAge } from './ageSignals.js'

// Play's purchase states as the plugin reports them on Android (Purchase.PurchaseState)
export const PLAY_PURCHASED = '1'
export const PLAY_PENDING = '2'
const INAPP = 'inapp'
// how long Play may not name a local purchase before it ends: a Google
// account taken off the device for an afternoon must not lock a child out
export const MISSING_MS = 3 * DAY_MS

let boxPromise = null
let injected = null

/**
 * The plugin, or null where there is none (the web, a test without one).
 * It travels in a box ({ store }) through the promises: a Capacitor plugin
 * is a proxy that answers EVERY property, "then" included, so a promise
 * resolved with it bare takes it for a promise and calls store.then() —
 * which Play does not have ("not implemented").
 */
export async function loadStore() {
  if (injected) return { store: injected }
  if (!isNativeApp()) return { store: null }
  if (!boxPromise) {
    boxPromise = import('@capgo/native-purchases')
      .then(async m => {
        const store = m.NativePurchases
        // belt and braces: also in capacitor.config.json (plugins.NativePurchases)
        try { await store.configure({ autoFinishTransactions: false }) } catch { /* older plugin: the config holds */ }
        return { store }
      })
      .catch(() => ({ store: null }))
  }
  return boxPromise
}

/** Unit tests only: a stand-in for the plugin (null removes it). */
export function setStoreForTests(store) { injected = store ?? null; boxPromise = null }

const ours = p => p && p.productIdentifier === FULL_VERSION_CONFIG.playProductId && typeof p.purchaseToken === 'string'

/**
 * The product as Play offers it in this country: { title, priceString } or
 * null. The price shown is Play's own (currency and VAT of the buyer's
 * country), never a figure of ours.
 */
export async function playProduct() {
  const { store } = await loadStore()
  if (!store) return null
  try {
    const { product } = await store.getProduct({ productIdentifier: FULL_VERSION_CONFIG.playProductId, productType: INAPP })
    return product && typeof product.priceString === 'string' ? { title: product.title ?? '', priceString: product.priceString } : null
  } catch { return null }
}

/** Tells Play the purchase has been delivered. A failure is made up for at the next start (settle). */
async function acknowledge(store, purchase) {
  if (purchase.isAcknowledged === true) return
  try { await store.acknowledgePurchase({ purchaseToken: purchase.purchaseToken }) } catch { /* settle() asks again */ }
}

/** A purchase as Play reports it → this device's full version: from the licence server, or from Play's word alone. */
async function redeemPurchase(store, purchase, { fetchImpl, now, instanceId } = {}) {
  if (String(purchase.purchaseState ?? PLAY_PURCHASED) === PLAY_PENDING) return { ok: false, reason: 'pending' }
  if (!serverAllowed()) {
    await acknowledge(store, purchase)
    return { ok: true, fullVersion: localFullVersion(now) }
  }
  return redeemPlay(purchase.purchaseToken, { fetchImpl, now, instanceId })
}

/**
 * Play's purchase dialog, then the licence.
 * → { ok: true, fullVersion } | { ok: false, reason }
 *   reason: 'cancelled' (the parent closed the dialog) | 'store' (no Play
 *   here) | 'offline' | 'age-…' (the USA, lib/ageSignals.js) | redeemPlay's reasons
 */
export async function buy({ fetchImpl, now = Date.now(), online = true } = {}) {
  if (!online) return { ok: false, reason: 'offline' }
  const { store } = await loadStore()
  if (!store) return { ok: false, reason: 'store' }
  await refreshCountry(store)
  if (!serverAllowed()) {
    const age = await checkAge()
    if (!age.ok) return age
  }
  let tx
  try {
    tx = await store.purchaseProduct({
      productIdentifier: FULL_VERSION_CONFIG.playProductId,
      productType: INAPP,
      quantity: 1,
      // the licence server acknowledges, after the licence is written
      autoAcknowledgePurchases: false,
      isConsumable: false,
    })
  } catch (e) {
    const code = String(e?.code ?? e?.message ?? '')
    // already bought with this Google account: that is a restore
    if (/ITEM_ALREADY_OWNED|already owned/i.test(code)) return restore({ fetchImpl, now, online })
    return { ok: false, reason: /USER_CANCELED|cancel/i.test(code) ? 'cancelled' : 'store' }
  }
  if (!ours(tx)) return { ok: false, reason: 'store' }
  return redeemPurchase(store, tx, { fetchImpl, now })
}

/** Our purchases among what Play holds for this Google account. */
async function ownedPurchases(store) {
  const { purchases = [] } = await store.getPurchases({ productType: INAPP })
  return purchases.filter(ours)
}

/**
 * "Kauf wiederherstellen".
 * → { ok: true, fullVersion } | { ok: false, reason } ('none': Play has no purchase of ours)
 */
export async function restore({ fetchImpl, now = Date.now(), online = true, instanceId = null } = {}) {
  if (!online) return { ok: false, reason: 'offline' }
  const { store } = await loadStore()
  if (!store) return { ok: false, reason: 'store' }
  await refreshCountry(store)
  let owned
  try { owned = await ownedPurchases(store) } catch { return { ok: false, reason: 'store' } }
  if (!owned.length) return { ok: false, reason: 'none' }
  // a completed purchase before a pending one
  const done = owned.find(p => String(p.purchaseState ?? PLAY_PURCHASED) === PLAY_PURCHASED)
  return redeemPurchase(store, done ?? owned[0], { fetchImpl, now, instanceId })
}

/**
 * At start (and back from the background): settles what Play holds.
 *   fv        this device's full version (state.fullVersion)
 * → { ok: true, fullVersion } when a purchase was (re)redeemed and should be
 *   saved, else { ok: false, reason } — quietly: nothing here speaks to a
 *   child, and a failure leaves the device as it was. `fullVersion` with a
 *   revokedAt: a local purchase has ended (MISSING_MS).
 */
export async function settle(fv, { fetchImpl, now = Date.now(), online = true } = {}) {
  if (!online) return { ok: false, reason: 'offline' }
  const { store } = await loadStore()
  if (!store) return { ok: false, reason: 'store' }
  await refreshCountry(store)
  let owned
  try { owned = await ownedPurchases(store) } catch { return { ok: false, reason: 'store' } }
  const done = owned.find(p => String(p.purchaseState ?? PLAY_PURCHASED) === PLAY_PURCHASED)
  if (isLocal(fv)) return settleLocal(store, fv, done, { fetchImpl, now })
  if (!done) return { ok: false, reason: 'none' }
  const unlocked = !!(fv && typeof fv.key === 'string' && fv.key && !fv.revokedAt)
  // not unlocked yet: this purchase is what unlocks it
  if (!unlocked) return redeemPurchase(store, done, { fetchImpl, now })
  // unlocked by this purchase, and Play still waits for the acknowledgement:
  // ask again with this device's place (the server acknowledges)
  if (fv.playToken === done.purchaseToken && done.isAcknowledged === false) {
    if (serverAllowed()) return redeemPurchase(store, done, { fetchImpl, now, instanceId: fv.instanceId })
    await acknowledge(store, done)
  }
  // unlocked, nothing owed to Play (or unlocked by a typed code: left alone)
  return { ok: false, reason: 'done' }
}

/** settle() for a device unlocked by Play's word alone. `done`: the purchase as Play names it now, if it does. */
async function settleLocal(store, fv, done, { fetchImpl, now }) {
  if (!done) {
    if (!fv.missingSince) return { ok: true, fullVersion: { ...fv, missingSince: now } }
    if (now - fv.missingSince < MISSING_MS) return { ok: false, reason: 'none' }
    return { ok: true, fullVersion: { revokedAt: new Date(now).toISOString() } }
  }
  // Play has named another country since: the purchase gets its code (once a
  // day at most, and what the device has stays if that does not work)
  if (serverAllowed() && now - (fv.lastTry || 0) >= DAY_MS) {
    const r = await redeemPurchase(store, done, { fetchImpl, now })
    return r.ok ? r : { ok: true, fullVersion: { ...withoutMissing(fv), lastTry: now } }
  }
  await acknowledge(store, done)
  return fv.missingSince ? { ok: true, fullVersion: withoutMissing(fv) } : { ok: false, reason: 'done' }
}

const withoutMissing = ({ missingSince, ...fv }) => fv // eslint-disable-line no-unused-vars
