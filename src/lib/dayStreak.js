/**
 * Whether the days played in a row (🔥) are shown.
 *
 * Not in the USA and not on the English website, which is read there too:
 * laws on children's apps in the USA (Vermont from 1 January 2027) look
 * critically at a count that is lost when a child skips a day. The count
 * itself goes on quietly, so a family that changes the country or the
 * language finds it again.
 */
import { EN } from './lang.js'
import { isNativeApp } from './platform.js'
import { inUsa, storeCountry, useStoreCountry } from './storeRegion.js'

export function dayStreakShown() {
  if (!isNativeApp()) return !EN
  if (inUsa()) return false
  return storeCountry() !== '' || !EN
}

/** The same, for a component: it changes once Play has named the country. */
export function useDayStreak() {
  useStoreCountry()
  return dayStreakShown()
}
