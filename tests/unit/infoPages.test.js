// The two pages about Tolubi for parents (scripts/info-pages.mjs), the site
// map and robots.txt: written from the script, the games named as in the
// app, every link and picture there, both languages pointing at each other.
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { html, FILES, TEXT } from '../../scripts/info-pages.mjs'
import { MODULES, WORLDS } from '../../src/modules.js'
import { LINES_EN } from '../../src/lib/en/lines.js'
import { FREE_GAMES } from '../../src/lib/fullVersion.js'

const PUBLIC = join(import.meta.dirname, '..', '..', 'public')
const read = f => readFileSync(join(PUBLIC, f), 'utf8').replaceAll('\r\n', '\n')

describe('the pages for parents', () => {
  for (const lang of ['de', 'en']) {
    it(`${lang}: written from the script`, () => expect(read(FILES[lang])).toBe(html(lang)))

    it(`${lang}: every game once, under its name in the app`, () => {
      const games = TEXT[lang].areas.flatMap(([, g]) => g)
      expect(games.map(g => g[0]).sort()).toEqual(MODULES.map(m => m.id).sort())
      for (const [id, title] of games) {
        const name = lang === 'de' ? MODULES.find(m => m.id === id).title : LINES_EN[`spielnamen/spiel-${id}`].split('. ')[0]
        expect(title.replaceAll('’', "'"), id).toBe(name)
      }
      expect(TEXT[lang].areas.length).toBe(WORLDS.length)
      expect(FREE_GAMES.length).toBe(5)
    })

    it(`${lang}: every link and picture of our own exists`, () => {
      const base = new URL(FILES[lang], 'https://tolubi.com/')
      const page = html(lang)
      const own = [...page.matchAll(/(?:href|src|content)="([^"]+)"/g)].map(m => m[1])
        .filter(u => /^https:\/\/tolubi\.com|^(?!https?:|mailto:)[\w./-]+\.\w+$/.test(u)).map(u => new URL(u, base).pathname.slice(1)).filter(Boolean)
      expect(own.length).toBeGreaterThan(35)
      expect(own.filter(f => !existsSync(join(PUBLIC, f)))).toEqual([])
    })

    it(`${lang}: title and description fit a search result, no invented ratings`, () => {
      expect(TEXT[lang].title.length).toBeLessThanOrEqual(62)
      expect(TEXT[lang].description.length).toBeLessThanOrEqual(160)
      expect(html(lang)).not.toMatch(/aggregateRating|ratingValue/)
      expect(JSON.stringify(TEXT[lang])).not.toMatch(/nachweislich|proven| – |—/i)
    })
  }

  it('the site map names both, robots.txt names the site map', () => {
    const map = read('sitemap.xml')
    for (const f of Object.values(FILES)) expect(map).toContain(`<loc>https://tolubi.com/${f}</loc>`)
    expect(read('robots.txt')).toContain('Sitemap: https://tolubi.com/sitemap.xml')
  })

  it('the English web app manifest differs from the German one only in its texts and paths', () => {
    const de = JSON.parse(read('manifest.webmanifest')), en = JSON.parse(read('manifest-en.webmanifest'))
    expect({ ...en, description: 0, lang: 0, start_url: 0, scope: 0 }).toEqual({ ...de, description: 0, lang: 0, start_url: 0, scope: 0 })
    expect(en.lang).toBe('en')
  })
})
