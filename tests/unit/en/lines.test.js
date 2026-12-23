// Tolubi's English voice: every sentence of the English app has its
// recording under audio/lumi/en/, the texts on the screen are the recorded
// ones, and nothing German is left in them.
import { describe, it, expect, vi } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
vi.hoisted(() => { globalThis.__TOLUBI_LANG__ = 'en' })
import { LINES, line, gameLine, helpLine } from '../../../src/lib/lumiLines.js'
import { FILE_EN } from '../../../src/lib/en/lines.js'
import { MODULES, WORLDS } from '../../../src/modules.js'

const ROOT = join(import.meta.dirname, '..', '..', '..')
const VOICE = join(ROOT, 'public', 'audio', 'lumi', 'en')
const list = dir => readdirSync(dir).flatMap(f => {
  const p = join(dir, f)
  return statSync(p).isDirectory() ? list(p) : [p]
})
const FILES = list(VOICE).map(p => p.slice(VOICE.length + 1).replaceAll('\\', '/').replace(/\.mp3$/, ''))
const GERMAN = /[äöüÄÖÜß„]|\b(und|der|die|das|nicht|ist|ein|eine|du|dein|Kind|Spiele?|Sterne|Level \d+ ist|Tippe|Zieh)\b/

describe("Tolubi's English sentences", () => {
  it('every sentence has its recording, and every recording a sentence', () => {
    const wanted = new Set(Object.keys(LINES).map(FILE_EN))
    expect([...wanted].filter(f => !FILES.includes(f))).toEqual([])
    expect(FILES.filter(f => !wanted.has(f))).toEqual([])
    for (const key of Object.keys(LINES)) expect(line(key).src, key).toMatch(/^audio\/lumi\/en\//)
  })

  it('no recording is empty or cut off (a tenth of a second is about 1 kB)', () => {
    expect(FILES.filter(f => statSync(join(VOICE, `${f}.mp3`)).size < 3000)).toEqual([])
  })

  it('one recording is never two different sentences', () => {
    const text = {}
    for (const [key, t] of Object.entries(LINES)) {
      const f = FILE_EN(key)
      expect(text[f] ?? t, key).toBe(t)
      text[f] = t
    }
  })

  it('nothing German is left, and the figure is called Tolubi', () => {
    for (const [key, t] of Object.entries(LINES)) {
      expect(t, key).not.toMatch(GERMAN)
      expect(t, key).not.toMatch(/Lumi\b/)
    }
  })

  it('a game tile says what modules.js says, the help names the game', () => {
    for (const m of MODULES) {
      expect(gameLine(m.id)?.text, m.id).toBe(m.say)
      expect(helpLine(m.id)?.text.startsWith(`${m.title}. `), m.id).toBe(true)
      expect(`${m.title} ${m.say}`, m.id).not.toMatch(GERMAN)
    }
    for (const w of WORLDS) expect(LINES[`menue/welt-${w.id}`], w.id).toBe(w.say)
  })

  it('every sentence the code asks for exists', () => {
    const keys = new Set()
    for (const f of list(join(ROOT, 'src')).filter(p => /\.(js|jsx)$/.test(p))) {
      for (const m of readFileSync(f, 'utf8').matchAll(/line\('([a-z]+\/[a-z0-9-]+)'\)/g)) keys.add(m[1])
    }
    expect([...keys].filter(k => !(k in LINES))).toEqual([])
  })
})
