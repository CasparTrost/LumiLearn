import { describe, it, expect } from 'vitest'
import { partGap, PART_GAP_MS } from '../../src/narrator.js'

describe('pause between two parts of one announcement', () => {
  it('the first part starts at once, or after its own gap', () => {
    expect(partGap({ src: 'a' }, 0)).toBe(0)
    expect(partGap({ src: 'a', gap: 300 }, 0)).toBe(300)
  })
  it('every later part waits at least PART_GAP_MS, longer if it asks for it', () => {
    expect(PART_GAP_MS).toBeGreaterThanOrEqual(400)
    expect(partGap({ src: 'b' }, 1)).toBe(PART_GAP_MS)
    expect(partGap({ src: 'b', gap: 280 }, 2)).toBe(PART_GAP_MS)
    expect(partGap({ src: 'b', gap: 900 }, 1)).toBe(900)
  })
})
