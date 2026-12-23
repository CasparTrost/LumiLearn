// No German text without its English side (scripts/i18n-scan.mjs lists them
// with file and line).
import { describe, it, expect } from 'vitest'
import { sources, untranslated } from '../../../scripts/i18n-scan.mjs'

describe('the English app', () => {
  it('has no text that exists in German only', () => {
    const files = sources()
    expect(files.length).toBeGreaterThan(100)
    expect(files.flatMap(f => untranslated(f).map(u => `${f}:${u.line} ${u.text}`))).toEqual([])
  })
})
