// The pages with the printable sheets (scripts/print): written from the
// script, every sheet and picture there, both languages pointing at each
// other, and nothing on them that is not true of the app.
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { html, PAGES, TEXT, SHORT, shortPage } from '../../scripts/print/pages.mjs'
import { PRINT, PDFS } from '../../scripts/print/words.mjs'
import { LETTERS } from '../../src/games/traceStrokes.js'
import { FREE_GAMES } from '../../src/lib/fullVersion.js'

const PUBLIC = join(import.meta.dirname, '..', '..', 'public')
const read = f => readFileSync(join(PUBLIC, f), 'utf8').replaceAll('\r\n', '\n')

describe('the pages with the printable sheets', () => {
  for (const [kind, files] of Object.entries(PAGES)) for (const lang of ['de', 'en']) {
    it(`${files[lang]}: written from the script, every link and picture of our own exists`, () => {
      const page = html(kind, lang)
      expect(read(files[lang])).toBe(page)
      const base = new URL(files[lang], 'https://tolubi.com/')
      const own = [...page.matchAll(/(?:href|src|content)="([^"]+)"/g)].map(m => m[1])
        .filter(u => /^https:\/\/tolubi\.com|^(?!https?:|mailto:)[\w./-]+\.\w+$/.test(u)).map(u => new URL(u, base).pathname.slice(1)).filter(Boolean)
      expect(own.length).toBeGreaterThan(15)
      expect(own.filter(f => !existsSync(join(PUBLIC, f)))).toEqual([])
    })
    it(`${files[lang]}: title and description fit a search result`, () => {
      const t = TEXT[lang][kind]
      expect(t.title.length).toBeLessThanOrEqual(62)
      expect(t.description.length).toBeLessThanOrEqual(160)
      expect(JSON.stringify(t)).not.toMatch(/nachweislich|proven| – |—|Lernspiel/i)
      expect(read('sitemap.xml')).toContain(`<loc>https://tolubi.com/${files[lang]}</loc>`)
    })
  }
  it('the short addresses lead to a page that exists', () => {
    for (const [path, [, to]] of Object.entries(SHORT)) {
      expect(read(`${path}/index.html`)).toBe(shortPage(path))
      const target = new URL(to, `https://tolubi.com/${path}/`).pathname.slice(1) || '../index.html'
      expect(existsSync(join(PUBLIC, target)), target).toBe(true)
    }
  })
  it('every letter has its word, the sheets are there and small enough for a phone', () => {
    for (const lang of ['de', 'en']) {
      expect(Object.keys(PRINT[lang].words)).toEqual(LETTERS)
      for (const f of Object.values(PDFS[lang])) expect(statSync(join(PUBLIC, 'druck', f)).size, f).toBeLessThan(1.5e6)
    }
  })
  it('the links to one sheet lead to a page the file has', () => {
    for (const lang of ['de', 'en']) for (const kind of ['letters', 'coloring']) {
      const files = Object.fromEntries(TEXT[lang][kind].files.map(([f, , n]) => [PDFS[lang][f], n]))
      const links = [...html(kind, lang).matchAll(/druck\/([\w-]+\.pdf)#page=(\d+)/g)].map(m => [m[1], +m[2]])
      for (const [file, n] of Object.entries(files)) expect(links.filter(l => l[0] === file).map(l => l[1]), file).toEqual(Array.from({ length: n }, (_, i) => i + 1))
    }
  })
  it('says what the app has: 24 coloring pages, the Mal-Atelier free, five free activities', () => {
    expect(readdirSync(join(PUBLIC, 'images', 'coloring')).filter(f => f.endsWith('.png')).length).toBe(24)
    expect(FREE_GAMES).toContain('coloring')
    expect(FREE_GAMES.length).toBe(5)
  })
})
