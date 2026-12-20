/**
 * Asking parents for a rating on Google Play, in the Android app only.
 *
 * Google Play's own dialog (In-App Review API, TolubiReviewPlugin.java). It is
 * asked for in the parent area, after the parent gate, never where a child
 * plays: Tolubi is a children's app, and the rating is the parents' call.
 *
 * When: a family that has really used Tolubi, on at least three different
 * days, and not more than once in 120 days, three times in all. Google has
 * its own quota on top and may show nothing; the app never learns whether a
 * rating was given, and nothing about it leaves the device.
 */
import { isNativeApp } from './platform.js'
import { readStore, writeStore } from '../hooks/safeStorage.js'

export const REVIEW_KEY = 'tolubi_review_asked'
export const MIN_DAYS_PLAYED = 3
export const PAUSE_DAYS = 120
export const MAX_ASKS = 3
const DAY = 86400000

/** Distinct days with play time, over all children of this device. */
export function daysPlayed(profiles) {
  const days = new Set()
  for (const p of profiles ?? []) {
    for (const [day, entry] of Object.entries(p?.playLog ?? {})) {
      if ((entry?.ms ?? 0) > 0) days.add(day)
    }
  }
  return days.size
}

function readAsked() {
  try {
    const v = JSON.parse(readStore(REVIEW_KEY, '[]'))
    return Array.isArray(v) ? v.filter(n => Number.isFinite(n)) : []
  } catch { return [] }
}

/** Whether to ask now. `asked` = earlier asks (ms), newest last. */
export function shouldAskReview({ profiles, now = Date.now(), asked = readAsked(), native = isNativeApp() }) {
  if (!native) return false
  if (asked.length >= MAX_ASKS) return false
  const last = asked[asked.length - 1]
  if (last && now - last < PAUSE_DAYS * DAY) return false
  return daysPlayed(profiles) >= MIN_DAYS_PLAYED
}

let review = null
// registered once; never returned through a promise (see lib/nativeFiles.js)
function bridge(registerPlugin) {
  if (!review) review = registerPlugin('TolubiReview')
  return review
}

/**
 * Asks Google Play for its rating dialog if the rules above allow it. The
 * ask is counted before Play answers, so a dialog that never appears is not
 * asked for again on the next visit.
 */
export async function maybeAskForReview(profiles, now = Date.now()) {
  const asked = readAsked()
  if (!shouldAskReview({ profiles, now, asked })) return false
  writeStore(REVIEW_KEY, JSON.stringify([...asked, now]))
  try {
    const { registerPlugin } = await import('@capacitor/core')
    const r = await bridge(registerPlugin).request()
    return !!r?.shown
  } catch { return false }
}
