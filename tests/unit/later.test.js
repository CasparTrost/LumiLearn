// The games' clock: it stops with the help or the quit question, and what
// was due comes in the order it was due.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { pausableTimers } from '../../src/lib/later.js'

describe('pausableTimers', () => {
  let t, log
  beforeEach(() => { vi.useFakeTimers(); log = []; t = pausableTimers(() => Date.now()) })
  afterEach(() => vi.useRealTimers())
  const note = s => () => log.push(s)

  it('stands still while held and goes on with the time that was left', () => {
    t.later(1000, note('a'))
    vi.advanceTimersByTime(600)
    t.hold(true)
    vi.advanceTimersByTime(60000)
    expect(log).toEqual([])
    t.hold(false)
    vi.advanceTimersByTime(399); expect(log).toEqual([])
    vi.advanceTimersByTime(1); expect(log).toEqual(['a'])
  })
  it('two steps of one scene keep their order over a pause', () => {
    t.later(300, note('second')); t.later(100, note('first')); t.later(300, note('third'))
    t.hold(true); vi.advanceTimersByTime(5000); t.hold(false)
    vi.advanceTimersByTime(300)
    expect(log).toEqual(['first', 'second', 'third'])
  })
  it('one set during the pause waits for its end', () => {
    t.hold(true)
    t.later(0, note('late'))
    vi.advanceTimersByTime(1000); expect(log).toEqual([])
    t.hold(false); vi.advanceTimersByTime(0); expect(log).toEqual(['late'])
  })
  it('clear drops all, held or not', () => {
    t.later(10, note('a')); t.hold(true); t.later(10, note('b')); t.clear(); t.hold(false)
    vi.advanceTimersByTime(1000)
    expect(log).toEqual([])
  })
})

describe('the games use it', () => {
  it('no game asks every 250 ms any more whether the pause is over', async () => {
    const { readdirSync, readFileSync } = await import('node:fs')
    const dir = new URL('../../src/games/', import.meta.url)
    const files = readdirSync(dir, { recursive: true }).filter(f => /\.jsx?$/.test(f))
    expect(files.length).toBeGreaterThan(40)
    const own = files.filter(f => /setTimeout\(run, 250\)|function useLater/.test(readFileSync(new URL(String(f).replaceAll('\\', '/'), dir), 'utf8')))
    expect(own).toEqual([])
  })
})
