/**
 * Whether the days played in a row (🔥) are shown.
 *
 * Not on the English website, which is read in the USA too: laws on
 * children's apps there (Vermont from 1 January 2027) look critically at a
 * count that is lost when a child skips a day. The count itself goes on
 * quietly, so a family that changes the language finds it again.
 *
 * (The Android app knows the country of the Google Play account and goes by
 * that: this file on the branch feature/android.)
 */
import { EN } from './lang.js'

export const dayStreakShown = () => !EN

/** The same, for a component (a hook in the Android app, so called like one here). */
export const useDayStreak = dayStreakShown
