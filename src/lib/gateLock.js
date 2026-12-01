// The parent gate counts wrong answers (PIN or question): after
// MAX_FAILS in a row it waits LOCK_MS before it takes the next one. Kept in
// the browser, so closing and opening the gate again does not start over.
import { readStore, writeStore, removeStore } from '../hooks/safeStorage.js'

export const MAX_FAILS = 3
export const LOCK_MS = 60_000
export const LOCK_KEY = 'lumi_gate_lock'

/** { fails, until } from the stored text (anything odd: nothing counted). */
export function parseLock(raw) {
  try {
    const v = JSON.parse(raw ?? 'null')
    return { fails: Math.max(0, Math.floor(+v?.fails || 0)), until: Math.max(0, +v?.until || 0) }
  } catch { return { fails: 0, until: 0 } }
}

/** Milliseconds still to wait (0: the gate takes answers). A clock set
 *  back never makes the wait longer than LOCK_MS. */
export const waitLeft = (lock, now = Date.now()) => Math.max(0, Math.min(LOCK_MS, lock.until - now))

/** After a wrong answer: counted, and the wait begins at the third. */
export function afterFail(lock, now = Date.now()) {
  const fails = (waitLeft(lock, now) ? 0 : lock.fails) + 1
  return fails >= MAX_FAILS ? { fails: 0, until: now + LOCK_MS } : { fails, until: 0 }
}

export const readLock = () => parseLock(readStore(LOCK_KEY))
export const noteFail = (now = Date.now()) => {
  const next = afterFail(readLock(), now)
  writeStore(LOCK_KEY, JSON.stringify(next))
  return next
}
export const clearLock = () => removeStore(LOCK_KEY)
