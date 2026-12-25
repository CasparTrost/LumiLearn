// The code and the files in public/ must agree. Each of these broke once:
// pictures missing for emoji the games show, recordings renamed, coloring
// pages replaced, a game without help text.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MODULES } from '../../src/modules.js'
import { MAX_LEVELS } from '../../src/AppContext.jsx'
import { emojiCode } from '../../src/lib/emojiArt.jsx'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const PUBLIC = join(ROOT, 'public')

function sources(dir = join(ROOT, 'src')) {
  return readdirSync(dir).flatMap(f => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return sources(p)
    return /\.(js|jsx)$/.test(f) && f !== 'emojiArtList.js' ? [[p, readFileSync(p, 'utf8')]] : []
  })
}
const SRC = sources()
// comments may name an emoji without showing it ("instead of ◀▶")
const code = text => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1')
const rel = p => p.slice(ROOT.length + 1)

// same marks scripts/generate-emoji-art.py leaves out: typographic, not pictures
const SKIP = new Set(['✦', '✧', '〰', '↔', '⌫'])
const EMOJI = /\p{Regional_Indicator}{2}|\p{Extended_Pictographic}️?\p{Emoji_Modifier}?(?:‍\p{Extended_Pictographic}️?\p{Emoji_Modifier}?)*/gu

describe('pictures', () => {
  it('every emoji in the code has a picture', () => {
    const missing = new Set()
    for (const [p, text] of SRC) {
      for (const [e] of code(text).matchAll(EMOJI)) {
        if (SKIP.has(e.replace('️', ''))) continue
        if (!existsSync(join(PUBLIC, 'sprites', 'emoji', emojiCode(e) + '.webp'))) missing.add(`${e} (${rel(p)})`)
      }
    }
    expect([...missing]).toEqual([])
  })
  it('every :px-name: picture exists', () => {
    const missing = new Set()
    for (const [p, text] of SRC) for (const [, n] of text.matchAll(/:px-([a-z0-9-]+):/g)) {
      if (!existsSync(join(PUBLIC, 'sprites', 'emoji', 'custom', n + '.webp'))) missing.add(`${n} (${rel(p)})`)
    }
    expect([...missing]).toEqual([])
  })
})

describe('recordings', () => {
  it('every audio path written in the code exists', () => {
    const missing = []
    for (const [p, text] of SRC) for (const [path] of text.matchAll(/audio\/[a-z0-9/_-]+\.mp3/g)) {
      if (!existsSync(join(PUBLIC, path))) missing.push(`${path} (${rel(p)})`)
    }
    expect(missing).toEqual([])
  })
  // Only recordings the app plays are shipped: Lumi's sentences
  // (src/lib/lumiLines.js, public/audio/lumi/<key>.mp3; in English
  // src/lib/en/lines.js, public/audio/lumi/en/<key>.mp3) and the animal
  // sounds (src/lib/animalSounds.js, public/audio/tiere). The older
  // narrator recordings (abc-abenteuer, allgemein, gefuehlswelt,
  // zahlen-entdecken) were silenced by narrator.js and are gone.
  it('every recording in public/audio is one the app plays', async () => {
    const { LINES } = await import('../../src/lib/lumiLines.js')
    const { LINES_EN, FILE_EN } = await import('../../src/lib/en/lines.js')
    const animals = readFileSync(join(ROOT, 'src/lib/animalSounds.js'), 'utf8')
    const playable = new Set([
      ...Object.keys(LINES).map(k => `audio/lumi/${k}.mp3`),
      ...Object.keys(LINES_EN).map(k => `audio/lumi/en/${FILE_EN(k)}.mp3`),
      ...[...animals.matchAll(/: '([a-z]+)'/g)].map(m => `audio/tiere/${m[1]}.mp3`),
    ])
    const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p] })
    const files = walk(join(PUBLIC, 'audio')).map(p => p.slice(PUBLIC.length + 1).split('\\').join('/'))
    expect(files.filter(f => !playable.has(f))).toEqual([])
    expect([...playable].filter(f => !files.includes(f))).toEqual([])
  })
})

describe('games', () => {
  const read = f => readFileSync(join(ROOT, f), 'utf8')
  const gameScreen = read('src/screens/GameScreen.jsx')
  const help = read('src/components/InfoButton.jsx')
  for (const m of MODULES) {
    it(`${m.id}: playable, with levels and help`, () => {
      expect(gameScreen).toMatch(new RegExp(`['\\s]${m.id}'?\\s*:`))
      expect(MAX_LEVELS[m.id], 'MAX_LEVELS').toBeGreaterThan(0)
      expect(help).toMatch(new RegExp(`['\\s]${m.id}'?\\s*:\\s*\\{`))
    })
  }
  it('every coloring page exists', () => {
    const text = read('src/games/ColoringGame.jsx')
    const files = [...text.matchAll(/images\/coloring\/([a-z0-9-]+\.png)/g)].map(m => m[1])
    expect(files.length).toBeGreaterThanOrEqual(6)
    for (const f of files) expect(existsSync(join(PUBLIC, 'images', 'coloring', f)), f).toBe(true)
  })
})

describe('installable app', () => {
  it('the manifest is valid and its icons exist', () => {
    const m = JSON.parse(readFileSync(join(PUBLIC, 'manifest.webmanifest'), 'utf8'))
    expect(m.start_url).toBe('/LumiLearn/')
    expect(m.icons.some(i => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true)
    for (const i of m.icons) expect(existsSync(join(PUBLIC, i.src)), i.src).toBe(true)
    expect(readFileSync(join(ROOT, 'index.html'), 'utf8')).toMatch(/rel="manifest"/)
  })
  // The app is called Tolubi; the mascot stays Lumi. The base path, the
  // save keys and the album database keep the old name (existing data).
  it('is named Tolubi wherever a person sees the app name', () => {
    const m = JSON.parse(readFileSync(join(PUBLIC, 'manifest.webmanifest'), 'utf8'))
    expect(m.name).toBe('Tolubi')
    expect(m.short_name).toBe('Tolubi')
    const index = readFileSync(join(ROOT, 'index.html'), 'utf8')
    expect(index).toMatch(/<title>Tolubi[^<]*<\/title>/)
    expect(index).toMatch(/apple-mobile-web-app-title" content="Tolubi"/)
    for (const f of ['impressum.html', 'datenschutz.html', 'lizenzen.html', 'agb.html', 'widerruf.html']) {
      const html = readFileSync(join(PUBLIC, f), 'utf8')
      expect(html, f).toMatch(/<title>[^<]*· Tolubi<\/title>/)
      expect(html, f).toContain('← Zurück zu Tolubi')
      expect(html, f).not.toContain('LumiLearn')
    }
    for (const f of ['src/screens/WelcomeScreen.jsx', 'src/screens/ParentScreen.jsx', 'src/components/LearningReport.jsx']) {
      expect(readFileSync(join(ROOT, f), 'utf8'), f).not.toContain('LumiLearn')
    }
  })
  // The figure is called Tolubi too. Names in the code (LumiFigure,
  // lumiLines, art="lumi", public/audio/lumi/) stay; no text a child or a
  // parent sees or hears says "Lumi".
  it('no text says "Lumi" (the figure is Tolubi)', () => {
    expect(MODULES.find(m => m.id === 'maze').title).toBe('Tolubi-Labyrinth')
    const found = []
    for (const [p, text] of sources()) {
      const code = text.replace(/\/\*[\s\S]*?\*\//g, '').split(/\r?\n/).map(l => l.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/\s.*$/, ''))
      code.forEach((l, i) => {
        for (const m of l.matchAll(/['"`>}]([^'"`<>{}]*\bLumis?\b[^'"`<>{}]*)/g)) {
          if (!/^unknown Lumi line: $/.test(m[1])) found.push(`${p.slice(ROOT.length + 1)}:${i + 1} ${m[1].trim()}`)
        }
      })
    }
    expect(found).toEqual([])
    for (const f of ['impressum.html', 'datenschutz.html', 'lizenzen.html', 'agb.html', 'widerruf.html', 'manifest.webmanifest']) {
      expect(readFileSync(join(PUBLIC, f), 'utf8'), f).not.toMatch(/\bLumis?\b/)
    }
  })
})
