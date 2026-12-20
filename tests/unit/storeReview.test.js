import { describe, it, expect, beforeEach, vi } from 'vitest'

const request = vi.fn(async () => ({ shown: true }))
vi.mock('@capacitor/core', () => ({ registerPlugin: () => ({ request }) }))

import { daysPlayed, shouldAskReview, maybeAskForReview, REVIEW_KEY, PAUSE_DAYS } from '../../src/lib/storeReview.js'
import { setNativeForTests } from '../../src/lib/platform.js'
import { readStore, removeStore } from '../../src/hooks/safeStorage.js'

const DAY = 86400000
const NOW = Date.UTC(2026, 11, 20, 12)
const kid = days => ({ playLog: Object.fromEntries(days.map(d => [d, { ms: 60000 }])) })

describe('rating dialog in the parent area (storeReview)', () => {
  beforeEach(() => { removeStore(REVIEW_KEY); request.mockClear(); setNativeForTests(true) })

  it('counts distinct days with play time over all children', () => {
    expect(daysPlayed([kid(['2026-12-01', '2026-12-02']), kid(['2026-12-02', '2026-12-03'])])).toBe(3)
    expect(daysPlayed([{ playLog: { '2026-12-01': { ms: 0 } } }])).toBe(0)
  })

  it('asks only a family that played on three days, in the Android app', () => {
    const three = [kid(['2026-12-01', '2026-12-02', '2026-12-03'])]
    expect(shouldAskReview({ profiles: [kid(['2026-12-01', '2026-12-02'])], now: NOW, asked: [], native: true })).toBe(false)
    expect(shouldAskReview({ profiles: three, now: NOW, asked: [], native: true })).toBe(true)
    expect(shouldAskReview({ profiles: three, now: NOW, asked: [], native: false })).toBe(false)
  })

  it('waits 120 days between asks and stops after three', () => {
    const three = [kid(['2026-12-01', '2026-12-02', '2026-12-03'])]
    expect(shouldAskReview({ profiles: three, now: NOW, asked: [NOW - 10 * DAY], native: true })).toBe(false)
    expect(shouldAskReview({ profiles: three, now: NOW, asked: [NOW - PAUSE_DAYS * DAY], native: true })).toBe(true)
    expect(shouldAskReview({ profiles: three, now: NOW, asked: [1, 2, 3], native: true })).toBe(false)
  })

  it('records the ask and calls Google Play once', async () => {
    const three = [kid(['2026-12-01', '2026-12-02', '2026-12-03'])]
    expect(await maybeAskForReview(three, NOW)).toBe(true)
    expect(request).toHaveBeenCalledTimes(1)
    expect(JSON.parse(readStore(REVIEW_KEY))).toEqual([NOW])
    expect(await maybeAskForReview(three, NOW + DAY)).toBe(false)
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('never on the web', async () => {
    setNativeForTests(false)
    expect(await maybeAskForReview([kid(['2026-12-01', '2026-12-02', '2026-12-03'])], NOW)).toBe(false)
    expect(request).not.toHaveBeenCalled()
  })
})
