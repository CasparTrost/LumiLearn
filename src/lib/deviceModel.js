/**
 * The phone's or tablet's model, in the Android app ("samsung SM-A546B").
 *
 * A purchase opens three devices. Deleting the app deletes the id the
 * licence server gave this device, so without a hint every reinstall would
 * take another of the three places. The hint is the model: the same Google
 * Play purchase on the same model gets its old place back.
 *
 * A model names no single device (millions share one). No Android id and no
 * other device identifier is read: this is a children's app. The price is
 * that two devices of exactly the same model share a place.
 *
 * Sent only together with a Google Play purchase (lib/fullVersion.js
 * redeemPlay), never on the web. Read by TolubiDevicePlugin.java.
 */
import { isNativeApp } from './platform.js'

let forced = null
/** Unit tests only: a model, or null to give it back to the app. */
export function setDeviceModelForTests(model) { forced = model ?? null }

/** → the model, or '' where it is not known (the web, no bridge): the purchase works without it. */
export async function deviceModel() {
  if (!isNativeApp()) return ''
  if (forced !== null) return forced
  try {
    const { registerPlugin } = await import('@capacitor/core')
    const r = await bridge(registerPlugin).model()
    return typeof r?.model === 'string' ? r.model.trim().slice(0, 80) : ''
  } catch { return '' }
}

let device = null
// registered once; never returned through a promise (see lib/nativeFiles.js)
function bridge(registerPlugin) {
  if (!device) device = registerPlugin('TolubiDevice')
  return device
}
